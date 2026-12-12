/**
 * 服务端解析 .xmind 文件 → 大纲文本（.mm.md）。
 * .xmind 是 zip 包：新版（XMind Zen/2020+）内含 content.json；
 * 旧版（XMind 8-）内含 content.xml。零依赖实现 zip 读取（node:zlib）。
 */
import { inflateRawSync } from "node:zlib";

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  offset: number;
}

/** 解析 zip 中央目录 → 条目列表（EOCD + CD 遍历，xmind 场景足够） */
function readZipEntries(buf: Buffer): ZipEntry[] {
  // 从尾部找 EOCD 签名 0x06054b50（注释区最长 65535）
  const minEocd = 22;
  if (buf.length < minEocd) throw new Error("文件太小，不是有效的 xmind");
  let eocd = -1;
  const stop = Math.max(0, buf.length - minEocd - 65535);
  for (let i = buf.length - minEocd; i >= stop; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip 目录未找到（不是有效的 xmind）");
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const flags = buf.readUInt16LE(p + 8);
    if (flags & 0x0001) throw new Error("加密的 xmind 文件暂不支持");
    const compressedSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const offset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf-8", p + 46, p + 46 + nameLen);
    entries.push({ name, method, compressedSize, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** 读取 zip 内单个文件内容 */
function readZipFile(buf: Buffer, entry: ZipEntry): Buffer {
  const o = entry.offset;
  if (buf.readUInt32LE(o) !== 0x04034b50) throw new Error(`zip 条目损坏：${entry.name}`);
  const nameLen = buf.readUInt16LE(o + 26);
  const extraLen = buf.readUInt16LE(o + 28);
  const dataStart = o + 30 + nameLen + extraLen;
  const data = buf.subarray(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return Buffer.from(data);
  if (entry.method === 8) return inflateRawSync(data);
  throw new Error(`不支持的压缩方式：${entry.method}`);
}

// ---------------- content.json（新版） ----------------

interface JsonTopic {
  title?: string;
  children?: { attached?: JsonTopic[] };
}

function cleanTitle(t: string): string {
  return t.replace(/\s*\n\s*/g, " ").trim();
}

function jsonTopicLines(topic: JsonTopic, depth: number, out: string[]): void {
  const title = cleanTitle(topic.title ?? "");
  const kids = topic.children?.attached ?? [];
  if (!title && kids.length === 0) return;
  out.push("  ".repeat(depth) + (title || "未命名"));
  for (const k of kids) jsonTopicLines(k, depth + 1, out);
}

function contentJsonToOutline(text: string): string {
  const parsed: unknown = JSON.parse(text);
  // 顶层为 sheet 数组；单对象时视作唯一 sheet（带 rootTopic）
  const sheet: unknown = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!sheet || typeof sheet !== "object") throw new Error("content.json 格式异常");
  const topic = (sheet as { rootTopic?: JsonTopic }).rootTopic;
  const rootTopic: JsonTopic | null =
    topic && typeof topic === "object" ? (topic as JsonTopic) : null;
  if (!rootTopic) throw new Error("content.json 中没有根主题");
  const out: string[] = [];
  jsonTopicLines(rootTopic, 0, out);
  if (!out.length) throw new Error("content.json 为空");
  return out.join("\n") + "\n";
}

// ---------------- content.xml（旧版） ----------------

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

interface XmlScope {
  start: number; // 内容起点（开标签结束处）
  end: number; // 闭标签起点
}

/** 在 region 内提取顶层 <topic ...>…</topic>（或自闭合 <topic/>）的作用域列表 */
function extractTopicScopes(region: string): Array<{ scope: XmlScope; selfClosing: boolean }> {
  const out: Array<{ scope: XmlScope; selfClosing: boolean }> = [];
  const openRe = /<topic\b[^>]*?(\/)?>/g;
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(region))) {
    const selfClosing = m[1] === "/";
    const after = m.index + m[0].length;
    if (selfClosing) {
      out.push({ scope: { start: after, end: after }, selfClosing: true });
      continue;
    }
    // 找匹配的 </topic>：计 <topic 开闭
    let depth = 1;
    let i = after;
    let close = -1;
    const tagRe = /<(\/?)topic\b[^>]*?(\/)?>/g;
    tagRe.lastIndex = after;
    let t: RegExpExecArray | null;
    while ((t = tagRe.exec(region))) {
      if (t[1] === "/") depth--;
      else if (t[2] !== "/") depth++;
      if (depth === 0) {
        close = t.index;
        break;
      }
    }
    if (close < 0) break; // 残缺
    out.push({ scope: { start: after, end: close }, selfClosing: false });
    tagRe.lastIndex = close;
    openRe.lastIndex = close + "</topic>".length;
  }
  return out;
}

/** 递归解析旧版 topic 节点 → 大纲行 */
function xmlTopicLines(region: string, depth: number, out: string[]): void {
  // title 在 children 之前：截取到第一个 <children 或 <topics 或结尾
  const cut = region.search(/<(children|topics)\b/);
  const head = cut >= 0 ? region.slice(0, cut) : region;
  const tm = /<title[^>]*>([\s\S]*?)<\/title>/.exec(head);
  const title = cleanTitle(tm ? decodeEntities(tm[1]) : "");
  const attachedRe = /<topics\b[^>]*type="attached"[^>]*>/;
  const kids: Array<{ scope: { start: number; end: number }; selfClosing: boolean; sub: string }> = [];
  const am = attachedRe.exec(region);
  if (am) {
    // 找到与之配对的 </topics>（同层）
    let depth = 1;
    const tagRe = /<(\/?)topics\b[^>]*?(\/)?>/g;
    tagRe.lastIndex = am.index + am[0].length;
    let t: RegExpExecArray | null;
    while ((t = tagRe.exec(region))) {
      if (t[1] === "/") depth--;
      else if (t[2] !== "/") depth++;
      if (depth === 0) {
        // 作用域 = 外层 <topics> 开标签结束 → 配对闭标签起点；
        // 注意子 topic 的索引基于该子字符串（sub），后续切片必须用 sub
        const sub = region.slice(am.index + am[0].length, t.index);
        for (const k of extractTopicScopes(sub)) kids.push({ ...k, sub });
        break;
      }
    }
  }
  if (!title && kids.length === 0) return;
  out.push("  ".repeat(depth) + (title || "未命名"));
  for (const k of kids) {
    if (k.selfClosing) {
      out.push("  ".repeat(depth + 1) + "未命名");
      continue;
    }
    xmlTopicLines(k.sub.slice(k.scope.start, k.scope.end), depth + 1, out);
  }
}

function contentXmlToOutline(xml: string): string {
  // 根 topic：<sheet> 下的第一个 <topic>
  const sheetM = /<sheet\b[^>]*>/.exec(xml);
  const from = sheetM ? sheetM.index + sheetM[0].length : 0;
  const scopes = extractTopicScopes(xml.slice(from));
  if (!scopes.length) throw new Error("content.xml 中没有根主题");
  const out: string[] = [];
  const first = scopes[0];
  if (first.selfClosing) throw new Error("content.xml 中没有根主题");
  xmlTopicLines(xml.slice(from + first.scope.start, from + first.scope.end), 0, out);
  if (!out.length) throw new Error("content.xml 为空");
  return out.join("\n") + "\n";
}

// ---------------- 入口 ----------------

/** .xmind 原始字节 → 大纲文本（写入 .mm.md 的内容） */
export function xmindToOutline(buf: Buffer): string {
  const entries = readZipEntries(buf);
  const jsonEntry = entries.find((e) => e.name === "content.json");
  if (jsonEntry) {
    const raw = readZipFile(buf, jsonEntry);
    return contentJsonToOutline(raw.toString("utf-8"));
  }
  const xmlEntry = entries.find((e) => e.name === "content.xml");
  if (xmlEntry) {
    const raw = readZipFile(buf, xmlEntry);
    return contentXmlToOutline(raw.toString("utf-8"));
  }
  throw new Error("xmind 内没有 content.json / content.xml");
}

/** 上传文件名 → 导图保存名（foo.xmind → foo.mm.md） */
export function xmindNameToMm(name: string): string {
  return name.replace(/\.xmind$/i, "") + ".mm.md";
}
