import { promises as fs } from "node:fs";
import path from "node:path";
import { getLibraryRepo } from "@/lib/docs/repos";
import { resolveSafe } from "@/lib/docs/fs";
import { syncPushNotes } from "@/lib/docs/sync";
import { annotationSidecarFile } from "@/lib/docs/annotations";

export const runtime = "nodejs";

/**
 * DELETE /api/docs/delete?path=<相对路径>&repo=<仓库id>(可选)
 * 删除笔记库中的文件或文件夹（连同内容），同步清理 PDF 标注 sidecar。
 */
export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const rel = (url.searchParams.get("path") ?? "").replace(/^\/+|\/+$/g, "");
  if (!rel) return Response.json({ error: "path required" }, { status: 400 });
  const repo = await getLibraryRepo(url.searchParams.get("repo"));
  if (!repo) return Response.json({ error: "unknown_repo" }, { status: 404 });
  const abs = resolveSafe(rel, repo.root);
  if (!abs || rel === "." || rel.startsWith(".")) {
    return Response.json({ error: "invalid path" }, { status: 400 });
  }
  const stat = await fs.stat(abs).catch(() => null);
  if (!stat) return Response.json({ error: "不存在" }, { status: 404 });

  await fs.rm(abs, { recursive: true, force: true });

  // PDF 标注 sidecar 一并清理：a/b/c.pdf → .annotations/a__b__c.pdf.annotations.json；
  // 文件夹删除时清理其下所有文档对应的 sidecar（按前缀匹配）
  try {
    const annDir = path.join(repo.root, ".annotations");
    if (stat.isDirectory()) {
      const dirPrefix = `${rel.replace(/\//g, "__")}__`;
      const files = await fs.readdir(annDir).catch(() => [] as string[]);
      for (const f of files) {
        if (f.startsWith(dirPrefix)) {
          await fs.rm(path.join(annDir, f), { force: true }).catch(() => {});
        }
      }
    } else {
      // 修复：必须用完整相对路径扁平化（旧逻辑 basename 丢目录，子目录文件的 sidecar 会残留成孤儿）
      await fs.rm(path.join(annDir, annotationSidecarFile(rel)), { force: true }).catch(() => {});
    }
  } catch {
    /* sidecar 清理尽力而为 */
  }

  try {
    await syncPushNotes(`web: delete ${rel}`, repo.root);
  } catch {
    /* 尽力而为 */
  }
  return Response.json({ ok: true });
}
