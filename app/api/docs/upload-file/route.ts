import { promises as fs } from "node:fs";
import path from "node:path";
import { repoFromRequest, getLibraryRepo } from "@/lib/docs/repos";
import { resolveSafe } from "@/lib/docs/fs";
import { syncPushNotes } from "@/lib/docs/sync";
import { xmindToOutline, xmindNameToMm } from "@/lib/mindmap/xmind";

export const runtime = "nodejs";

const MAX_BYTES = 200 * 1024 * 1024;

/**
 * 拖拽/按钮上传到笔记库：
 * - .pdf  → 原样保存（被墙站点兜底：本地浏览器下载后直接拖进来）
 * - .xmind → 解析为大纲文本，保存为同名 .mm.md 思维导图（可在笔记库实时编辑）
 * - .mm.md → 大纲文本原样入库
 */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "expected multipart form-data" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "file required" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json(
      { error: `文件超过 ${MAX_BYTES / 1024 / 1024}MB 限制` },
      { status: 413 },
    );
  }
  const buf = Buffer.from(await file.arrayBuffer());
  if (!buf.length) {
    return Response.json({ error: "空文件" }, { status: 400 });
  }

  const dir = String(form.get("dir") ?? "").replace(/^\/+|\/+$/g, "");
  let name = String(form.get("name") ?? file.name ?? "imported");
  name = decodeURIComponent(name).replace(/[\0/\\<>:"|?*\s]+/g, "_").replace(/^\.+/, "");
  if (!name) name = "imported";
  name = name.slice(-120);

  const repo = await repoFromRequest(req, String(form.get("repo") ?? ""));
  if (!repo) return Response.json({ error: "unknown_repo" }, { status: 404 });

  const writeOut = async (rel: string, content: string | Buffer, kind: string) => {
    const abs = resolveSafe(rel, repo.root);
    if (!abs) return { error: "invalid path" } as const;
    if (dir) await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, content);
    try {
      await syncPushNotes(`web: upload ${rel}`, repo.root);
    } catch {
      /* 尽力而为 */
    }
    return { path: rel, kind, bytes: content.length } as const;
  };

  // ---- .xmind → 大纲 .mm.md ----
  if (/\.xmind$/i.test(name)) {
    let outline: string;
    try {
      outline = xmindToOutline(buf);
    } catch (e) {
      return Response.json(
        { error: `解析 xmind 失败：${(e as Error).message}` },
        { status: 415 },
      );
    }
    const mmName = xmindNameToMm(name);
    const out = await writeOut(dir ? `${dir}/${mmName}` : mmName, outline, "mindmap");
    if ("error" in out) return Response.json({ error: out.error }, { status: 400 });
    return Response.json(out);
  }

  // ---- .mm.md 大纲文本直传 ----
  if (/\.mm\.md$/i.test(name)) {
    const out = await writeOut(dir ? `${dir}/${name}` : name, buf.toString("utf-8"), "mindmap");
    if ("error" in out) return Response.json({ error: out.error }, { status: 400 });
    return Response.json(out);
  }

  // ---- PDF（原有逻辑） ----
  if (buf.length < 5 || !buf.subarray(0, 5).toString("latin1").startsWith("%PDF-")) {
    return Response.json({ error: "不是有效的 PDF 文件" }, { status: 415 });
  }
  let pdfName = name;
  if (!/\.pdf$/i.test(pdfName)) pdfName += ".pdf";
  const out = await writeOut(dir ? `${dir}/${pdfName}` : pdfName, buf, "pdf");
  if ("error" in out) return Response.json({ error: out.error }, { status: 400 });
  return Response.json(out);
}
