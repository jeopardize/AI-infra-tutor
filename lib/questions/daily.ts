import { saveToGit, loadFromGit } from "@/lib/data/repo-storage";
import type { QuestionItem } from "@/lib/storage";
import type { ServerQuestionProgress } from "@/lib/notify/progress";

/** 每日推送/展示的题目数量（企业微信 8 点推送与网页总览共用） */
export const PUSH_COUNT = 10;

/** 每日题目（多仓库：题目带所属仓标识） */
export type DailyQuestion = QuestionItem & {
  repo?: string;
  repoName?: string;
  file?: string;
};

/**
 * 每日题目集合：每天挑选一批，同时用于企业微信 8 点推送和网页总览页。
 * repos = 出题仓库集合（用户可配置「近期学习的仓」；为空表示全部仓库）。
 */
export interface DailySet {
  date: string;
  repos: string[];
  questions: DailyQuestion[];
  summary?: string;
  sentAt?: number;
}

/** 「近期学习」仓库配置（个人配置，持久化到 git 数据仓库跨设备同步） */
export interface DailyRepoConfig {
  repos: string[];
}

export async function loadDailyRepoConfig(): Promise<DailyRepoConfig> {
  const cfg = await loadFromGit<DailyRepoConfig | null>("daily-repo-config", null);
  return cfg && Array.isArray(cfg.repos) ? { repos: cfg.repos } : { repos: [] };
}

export async function saveDailyRepoConfig(repos: string[]): Promise<DailyRepoConfig> {
  const cfg: DailyRepoConfig = { repos };
  await saveToGit("daily-repo-config", cfg);
  return cfg;
}

export function localDateStr(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * 优先级：gap > unknown > learning > mastered，越久未复习越靠前。
 * 叠加少量随机抖动，避免分数接近的题目每天以固定顺序霸榜。
 */
export function pickDailyQuestions(
  questions: QuestionItem[],
  progress: ServerQuestionProgress,
): QuestionItem[] {
  const score = (q: QuestionItem) => {
    const p = progress[q.id];
    const status = p?.status ?? "unknown";
    const w = status === "gap" ? 0 : status === "unknown" ? 1 : status === "learning" ? 2 : 3;
    const lastReviewed = p?.lastReviewedAt ?? 0;
    const stale = Math.min(
      (Date.now() - lastReviewed) / (1000 * 60 * 60 * 24),
      30,
    );
    return w * 10 - stale / 3;
  };
  return questions
    .map((q) => ({ q, s: score(q) + Math.random() * 0.8 }))
    .sort((a, b) => a.s - b.s)
    .slice(0, PUSH_COUNT)
    .map((x) => x.q);
}

/** 当日集合是否可复用：同一天且出题仓集合一致（顺序无关） */
function sameRepos(a: string[] | undefined, b: string[]): boolean {
  const sa = [...(a ?? [])].sort().join(",");
  const sb = [...b].sort().join(",");
  return sa === sb;
}

export async function ensureDailySet(
  questions: QuestionItem[],
  progress: ServerQuestionProgress,
  repos: string[],
): Promise<DailySet> {
  const today = localDateStr();
  const existing = await loadFromGit<DailySet>("daily-questions", null as unknown as DailySet);
  if (
    existing &&
    existing.date === today &&
    sameRepos(existing.repos, repos) &&
    existing.questions?.length
  ) {
    return existing;
  }
  // 轮换：把上一天集合里的题目往后排，保证每日题目有更新
  const prevIds = new Set(
    existing && existing.date !== today ? (existing.questions ?? []).map((q) => q.id) : [],
  );
  const pool = questions.filter((q) => !prevIds.has(q.id));
  const source = pool.length >= PUSH_COUNT ? pool : questions;
  const set: DailySet = {
    date: today,
    repos,
    summary: "",
    questions: pickDailyQuestions(source, progress) as DailyQuestion[],
  };
  await saveToGit("daily-questions", set);
  return set;
}

export async function markDailySetSent(set: DailySet): Promise<DailySet> {
  const next = { ...set, sentAt: Date.now() };
  await saveToGit("daily-questions", next);
  return next;
}
