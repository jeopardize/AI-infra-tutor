import { localDateStr } from "@/lib/questions/daily";
import { ensureDailySet } from "@/lib/questions/daily";
import { loadQuestionProgressSafe } from "@/lib/notify/progress";
import { dailyRepoIds, ensureLegacyMigrated, loadUnionBank } from "@/lib/questions/multi";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * GET /api/daily
 * 返回今天的每日题目集合（与企业微信推送保持一致）。
 * 多仓库：按用户配置的「近期学习的仓」联合出题；未配置时用全部仓库。
 * 当天没有记录（或出题仓集合变化）时按掌握度/复习时间重新挑选并持久化。
 */
export async function GET() {
  try {
    await ensureLegacyMigrated();
    const { ids } = await dailyRepoIds();
    const questions = await loadUnionBank(ids);
    if (!questions.length) {
      return Response.json({
        date: localDateStr(),
        repos: ids,
        questions: [],
        summary: "",
        emptyReason: "题库为空，请先在题库页面添加题目。",
      });
    }
    const progress = await loadQuestionProgressSafe();
    const set = await ensureDailySet(questions, progress, ids);
    return Response.json(set);
  } catch (err) {
    console.error("[api/daily] GET failed:", err);
    return Response.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }
}
