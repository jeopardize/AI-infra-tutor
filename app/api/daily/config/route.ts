import { listLibraryRepos } from "@/lib/docs/repos";
import { loadDailyRepoConfig, saveDailyRepoConfig } from "@/lib/questions/daily";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * 「近期学习的仓」配置（每日题目出题范围）。
 * GET  /api/daily/config -> { repos: string[], all: [{id,name,exists}] }
 * POST /api/daily/config { repos: string[] } -> 保存（ids 全量校验）
 * repos 为空 = 全部仓库。
 */
export async function GET() {
  const [cfg, repos] = await Promise.all([loadDailyRepoConfig(), listLibraryRepos()]);
  return Response.json({
    repos: cfg.repos,
    all: repos.map((r) => ({ id: r.id, name: r.name })),
  });
}

export async function POST(req: Request) {
  let body: { repos?: string[] };
  try {
    body = (await req.json()) as { repos?: string[] };
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  if (!Array.isArray(body.repos)) {
    return Response.json({ error: "repos required" }, { status: 400 });
  }
  const repos = await listLibraryRepos();
  const valid = new Set(repos.map((r) => r.id));
  const cleaned = [...new Set(body.repos.filter((id) => typeof id === "string" && valid.has(id)))];
  await saveDailyRepoConfig(cleaned);
  return Response.json({ repos: cleaned });
}
