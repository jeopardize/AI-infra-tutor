import { getLibraryRepo } from "@/lib/docs/repos";
import { extractPdfIndex } from "@/lib/docs/search";

export const runtime = "nodejs";
// 文字层提取可能持续数秒（大 PDF 首次建索引）
export const maxDuration = 120;

/** 提取单个 PDF 文字层并写入 .search-index 缓存（前端逐个触发，避免一次请求提取全部） */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { path?: string; repo?: string } | null;
  const rel = (body?.path ?? "").trim();
  const repo = await getLibraryRepo(body?.repo ?? null);
  if (!repo) return Response.json({ error: "unknown_repo" }, { status: 404 });
  if (!rel) return Response.json({ error: "missing_path" }, { status: 400 });
  try {
    const r = await extractPdfIndex(repo.root, rel);
    return Response.json(r, { status: r.ok ? 200 : 400 });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
