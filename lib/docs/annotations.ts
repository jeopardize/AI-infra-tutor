import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * PDF 标注 sidecar 的路径换算与迁移（与 /api/docs/annotations 的扁平化规则一致）：
 * a/b/c.pdf → <repo>/.annotations/a__b__c.pdf.annotations.json
 * md 笔记的红/蓝笔批注写在文件内容里，天然随文件移动，无需处理。
 */

export function annotationSidecarFile(rel: string): string {
  return `${rel.split("/").join("__")}.annotations.json`;
}

/**
 * 文件/文件夹移动或重命名后，同步迁移其 PDF 标注 sidecar（反馈：标注要跟随文档移动）。
 * - 文件：.annotations/{flat(old)} → {flat(new)}（源存在才迁移，目标为陈旧残留时直接覆盖）
 * - 文件夹：所有 {flat(old)}__ 前缀的 sidecar 改挂到 {flat(new)}__ 前缀下
 * 尽力而为：无 sidecar / .annotations 不存在 → 返回 0，绝不影响移动主流程。
 * @returns 迁移的 sidecar 个数
 */
export async function migrateAnnotationSidecars(
  root: string,
  oldRel: string,
  newRel: string,
  isDir: boolean,
): Promise<number> {
  const annDir = path.join(root, ".annotations");
  try {
    if (!isDir) {
      const from = path.join(annDir, annotationSidecarFile(oldRel));
      await fs.access(from);
      await fs.mkdir(annDir, { recursive: true });
      await fs.rename(from, path.join(annDir, annotationSidecarFile(newRel)));
      return 1;
    }
    const oldPrefix = `${oldRel.split("/").join("__")}__`;
    const newPrefix = `${newRel.split("/").join("__")}__`;
    const files = await fs.readdir(annDir).catch(() => [] as string[]);
    let moved = 0;
    for (const f of files) {
      if (!f.startsWith(oldPrefix) || !f.endsWith(".annotations.json")) continue;
      await fs.rename(path.join(annDir, f), path.join(annDir, newPrefix + f.slice(oldPrefix.length)));
      moved += 1;
    }
    return moved;
  } catch {
    return 0;
  }
}
