import { listLibraryRepos, type LibraryRepo } from "@/lib/docs/repos";
import { loadQuestionBank, migrateLegacyBankIfNeeded, type BankQuestion } from "./store";
import { loadDailyRepoConfig } from "./daily";

/**
 * 多仓库题库聚合（每日题目 / 模拟面试按仓取题等共用）。
 */

/** 解析每日出题仓库列表：用户配置「近期学习的仓」；为空 = 全部仓库 */
export async function dailyRepoIds(): Promise<{ repos: LibraryRepo[]; ids: string[] }> {
  const repos = await listLibraryRepos();
  const cfg = await loadDailyRepoConfig();
  const valid = new Set(repos.map((r) => r.id));
  const configured = cfg.repos.filter((id) => valid.has(id));
  const ids = configured.length ? configured : repos.map((r) => r.id);
  return { repos, ids };
}

/** 汇总多个仓库的题库（每题带 repo / repoName 标识） */
export async function loadUnionBank(ids: string[]): Promise<BankQuestion[]> {
  const all: BankQuestion[] = [];
  for (const id of ids) {
    const { questions } = await loadQuestionBank(id);
    all.push(...questions);
  }
  return all;
}

/** 默认仓库的遗留 JSON 题库迁移（幂等，只做一次） */
export async function ensureLegacyMigrated(): Promise<void> {
  try {
    await migrateLegacyBankIfNeeded();
  } catch {
    /* 尽力而为 */
  }
}
