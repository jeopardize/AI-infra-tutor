import { getLibraryRepo } from "@/lib/docs/repos";
import { searchMd, searchPdfs } from "@/lib/docs/search";
import { syncPullNotes } from "@/lib/docs/sync";

export const runtime = "nodejs";

/** 笔记库全文搜索：md 全文 + 已建索引的 PDF 文字层；未建索引的 PDF 返回路径列表 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { q?: string; repo?: string } | null;
  const q = (body?.q ?? "").trim();
  const repo = await getLibraryRepo(body?.repo ?? null);
  if (!repo) return Response.json({ error: "unknown_repo" }, { status: 404 });
  if (q.length < 2) return Response.json({ md: [], pdf: [], unindexed: [] });
  // 与目录树/读取一致：搜索前先拉远端最新笔记（尽力而为）
  await syncPullNotes(repo.root);
  const [md, pdfRes] = await Promise.all([searchMd(repo.root, q), searchPdfs(repo.root, q)]);
  return Response.json({ md, pdf: pdfRes.hits, unindexed: pdfRes.unindexed });
}
