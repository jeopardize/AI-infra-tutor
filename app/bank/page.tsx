"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useT } from "@/lib/i18n/context";
import { AddQuestionsPanel } from "@/components/bank/AddQuestionsPanel";
import { BrowseQuestionsPanel, type BankQuestion } from "@/components/bank/BrowseQuestionsPanel";
import type { BankCategoryOption } from "@/components/bank/EditQuestionDialog";
import { FolderGit2, Loader2 } from "lucide-react";

interface QuestionsResp {
  repo?: string;
  root?: string;
  categories?: { path: string; label: string; file: string }[];
  questions?: BankQuestion[];
  error?: string;
}

/** 笔记仓库选项（/api/docs/repos） */
interface RepoOption {
  id: string;
  name: string;
  root: string;
  exists: boolean;
  isRepo: boolean;
}

function BankInner() {
  const t = useT();
  const [tab, setTab] = useState<"add" | "browse">("browse");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [categories, setCategories] = useState<BankCategoryOption[]>([]);
  const [items, setItems] = useState<BankQuestion[]>([]);
  const [root, setRoot] = useState("");
  // 多仓库：当前题库所在笔记仓库（每个仓库独立题库）
  const [repos, setRepos] = useState<RepoOption[]>([]);
  const [repoId, setRepoId] = useState("default");

  useEffect(() => {
    fetch("/api/docs/repos")
      .then((r) => r.json())
      .then((d: { repos?: RepoOption[] }) => setRepos(d.repos ?? []))
      .catch(() => setRepos([]));
  }, []);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const q = id && id !== "default" ? `?repo=${encodeURIComponent(id)}` : "";
      const res = await fetch(`/api/questions${q}`);
      const data = (await res.json()) as QuestionsResp;
      if (data.error) {
        setLoadError(data.error);
        setItems([]);
        setCategories([]);
      } else {
        setCategories(data.categories ?? []);
        setItems(data.questions ?? []);
        setRoot(data.root ?? "");
        setLoadError("");
      }
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(repoId);
  }, [load, repoId]);

  const afterChange = () => setRefreshKey((k) => k + 1);

  const repoName = repos.find((r) => r.id === repoId)?.name ?? repoId;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center gap-3 mb-1">
        <h1 className="text-2xl font-bold">{t.bank.title}</h1>
        {/* 仓库选择：每个笔记仓库有独立题库 */}
        <label className="flex items-center gap-1.5 text-xs text-zinc-500">
          <FolderGit2 className="w-3.5 h-3.5 text-amber-500" />
          {t.bank.repoLabel}
          <select
            value={repoId}
            onChange={(e) => setRepoId(e.target.value)}
            className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
          >
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.exists ? "" : "（目录缺失）"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-zinc-500 dark:text-zinc-400 mb-2">{t.bank.subtitle}</p>
      <p className="text-xs text-zinc-400 mb-6 break-all">
        {t.bank.rootHint(repoName, root || "~/Documents/knowlege_library")}
      </p>

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={() => setTab("browse")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
            tab === "browse"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          }`}
        >
          {t.bank.browseTab}
        </button>
        <button
          onClick={() => setTab("add")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
            tab === "add"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          }`}
        >
          {t.bank.addTab}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 p-8 text-zinc-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> {t.bank.loadingRepo}
        </div>
      ) : loadError ? (
        <div className="p-8 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 text-sm">
          {t.bank.loadFailed(loadError)}
        </div>
      ) : tab === "browse" ? (
        <BrowseQuestionsPanel
          refreshKey={refreshKey}
          categories={categories}
          items={items}
          onChange={afterChange}
          repo={repoId}
        />
      ) : (
        <AddQuestionsPanel categories={categories} onSaved={afterChange} repo={repoId} />
      )}
    </div>
  );
}

export default function BankPage() {
  return (
    <Suspense fallback={<div className="p-6 text-zinc-500">Loading...</div>}>
      <BankInner />
    </Suspense>
  );
}
