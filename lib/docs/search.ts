import { promises as fs } from "node:fs";
import path from "node:path";
import { resolveSafe, scanLibrary, type DocNode } from "./fs";

/**
 * 笔记库全文搜索（反馈：pdf 全文搜索——md 笔记 + PDF 文字层）。
 *
 * - md：每次搜索直接读文件匹配（文本小，成本可忽略）。
 * - PDF：文字层提取成本高，按文件缓存到笔记库根的 .search-index/ 旁车文件
 *   （含 mtime+size 校验，文件没变就复用）；搜索时未建索引的文件只上报路径，
 *   由 /api/search/index 逐个提取（前端在后台逐个触发，避免一次请求卡住）。
 */

export interface SearchHit {
  path: string;
  name: string;
  dir: string;
  kind: "md" | "pdf";
  /** md：行号（1 起）；pdf：页码（1 起） */
  loc: number;
  snippet: string;
  /** 匹配词在 snippet 内的偏移与长度（前端渲染 <mark> 用） */
  matchStart: number;
  matchLen: number;
}

const MD_EXT = new Set([".md", ".markdown"]);
const PDF_EXT = ".pdf";
const MAX_HITS_PER_FILE = 6;
const MAX_MD_HITS = 80;
const MAX_PDF_HITS = 80;
const SNIPPET_RADIUS = 48;
const PDF_MAX_BYTES = 40 * 1024 * 1024;

function collectFiles(node: DocNode, exts: Set<string>, out: DocNode[]): DocNode[] {
  if (node.type === "file") {
    if (node.ext && exts.has(node.ext)) out.push(node);
  } else {
    for (const c of node.children ?? []) collectFiles(c, exts, out);
  }
  return out;
}

function buildSnippet(text: string, idx: number, len: number) {
  const start = Math.max(0, idx - SNIPPET_RADIUS);
  const end = Math.min(text.length, idx + len + SNIPPET_RADIUS);
  const lead = start > 0 ? "…" : "";
  const tail = end < text.length ? "…" : "";
  return {
    snippet: lead + text.slice(start, end) + tail,
    matchStart: lead.length + (idx - start),
    matchLen: len,
  };
}

export async function searchMd(root: string, q: string): Promise<SearchHit[]> {
  const needle = q.toLowerCase();
  if (!needle) return [];
  const tree = await scanLibrary(root);
  if (!tree) return [];
  const files = collectFiles(tree, MD_EXT, []);
  const out: SearchHit[] = [];
  for (const f of files) {
    if (out.length >= MAX_MD_HITS) break;
    let text = "";
    try {
      const abs = resolveSafe(f.path, root);
      if (!abs) continue;
      text = await fs.readFile(abs, "utf-8");
    } catch {
      continue;
    }
    const lines = text.split("\n");
    let inFile = 0;
    for (let i = 0; i < lines.length && inFile < MAX_HITS_PER_FILE && out.length + inFile < MAX_MD_HITS; i++) {
      const lower = lines[i].toLowerCase();
      const idx = lower.indexOf(needle);
      if (idx === -1) continue;
      const s = buildSnippet(lines[i], idx, needle.length);
      out.push({
        path: f.path,
        name: f.name,
        dir: path.posix.dirname(f.path) === "." ? "" : path.posix.dirname(f.path),
        kind: "md",
        loc: i + 1,
        ...s,
      });
      inFile++;
    }
  }
  return out;
}

/* ---------------- PDF ---------------- */

interface PdfIndex {
  mtimeMs: number;
  size: number;
  pages: string[];
}

function indexDir(root: string): string {
  return path.join(root, ".search-index");
}

function indexFile(root: string, rel: string): string {
  return path.join(indexDir(root), Buffer.from(rel).toString("base64url") + ".json");
}

export async function listPdfs(root: string): Promise<DocNode[]> {
  const tree = await scanLibrary(root);
  if (!tree) return [];
  return collectFiles(tree, new Set([PDF_EXT]), []);
}

async function loadPdfIndex(root: string, rel: string, mtimeMs: number, size: number): Promise<PdfIndex | null> {
  try {
    const j = JSON.parse(await fs.readFile(indexFile(root, rel), "utf-8")) as PdfIndex;
    if (j.mtimeMs === mtimeMs && j.size === size && Array.isArray(j.pages)) return j;
  } catch {
    /* 无缓存/已失效 */
  }
  return null;
}

async function savePdfIndex(root: string, rel: string, idx: PdfIndex): Promise<void> {
  await fs.mkdir(indexDir(root), { recursive: true });
  await fs.writeFile(indexFile(root, rel), JSON.stringify(idx), "utf-8");
}

/** 搜索已建索引的 PDF；未建索引的返回路径列表（前端逐个触发提取） */
export async function searchPdfs(root: string, q: string): Promise<{ hits: SearchHit[]; unindexed: string[] }> {
  const needle = q.toLowerCase();
  const hits: SearchHit[] = [];
  const unindexed: string[] = [];
  if (!needle) return { hits, unindexed };
  const pdfs = await listPdfs(root);
  for (const f of pdfs) {
    const abs = resolveSafe(f.path, root);
    if (!abs) continue;
    let stat;
    try {
      stat = await fs.stat(abs);
    } catch {
      continue;
    }
    const idx = await loadPdfIndex(root, f.path, stat.mtimeMs, stat.size);
    if (!idx) {
      unindexed.push(f.path);
      continue;
    }
    let inFile = 0;
    for (let p = 0; p < idx.pages.length && inFile < MAX_HITS_PER_FILE && hits.length < MAX_PDF_HITS; p++) {
      const text = idx.pages[p];
      const lower = text.toLowerCase();
      const at = lower.indexOf(needle);
      if (at === -1) continue;
      const s = buildSnippet(text, at, needle.length);
      hits.push({
        path: f.path,
        name: f.name,
        dir: path.posix.dirname(f.path) === "." ? "" : path.posix.dirname(f.path),
        kind: "pdf",
        loc: p + 1,
        ...s,
      });
      inFile++;
    }
  }
  return { hits, unindexed };
}

/** 提取单个 PDF 的文字层并写入缓存（/api/search/index 调用，逐文件触发） */
export async function extractPdfIndex(root: string, rel: string): Promise<{ ok: boolean; pages?: number; error?: string }> {
  const abs = resolveSafe(rel, root);
  if (!abs) return { ok: false, error: "invalid_path" };
  const stat = await fs.stat(abs).catch(() => null);
  if (!stat || !stat.isFile()) return { ok: false, error: "not_found" };
  if (stat.size > PDF_MAX_BYTES) return { ok: false, error: "too_large" };
  const existing = await loadPdfIndex(root, rel, stat.mtimeMs, stat.size);
  if (existing) return { ok: true, pages: existing.pages.length };
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(await fs.readFile(abs));
  const doc = await pdfjs.getDocument({
    data,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  }).promise;
  try {
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      let text = "";
      let lastY: number | null = null;
      for (const item of tc.items as Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>) {
        if (typeof item.str !== "string") continue;
        const y = item.transform ? item.transform[5] : undefined;
        if (!text) {
          text = item.str;
        } else if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
          text += "\n" + item.str;
        } else {
          text += " " + item.str;
        }
        if (y !== undefined) lastY = y;
      }
      pages.push(text);
    }
    await savePdfIndex(root, rel, { mtimeMs: stat.mtimeMs, size: stat.size, pages });
    return { ok: true, pages: pages.length };
  } finally {
    await doc.destroy().catch(() => undefined);
  }
}
