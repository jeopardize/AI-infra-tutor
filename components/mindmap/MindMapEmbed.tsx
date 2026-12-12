"use client";

/**
 * md 笔记中引用导图文件（![导图](path/to.mm.md)）的实时渲染块。
 * - 读取笔记库文件内容并渲染只读导图（可平移/缩放/折叠）。
 * - 导图文件在别处保存后（同页事件 / 跨标签 BroadcastChannel）自动刷新。
 */
import { useCallback, useEffect, useState } from "react";
import { FileWarning, Loader2, PencilLine } from "lucide-react";
import { MindMap } from "@/components/mindmap/MindMap";
import { subscribeUpdate, requestOpenMindMap } from "@/lib/docs/live-events";
import { useT } from "@/lib/i18n/context";

export function MindMapEmbed({
  path,
  repo,
  name,
}: {
  /** 仓库相对路径（.mm.md） */
  path: string;
  repo?: string | null;
  /** 展示名（缺省取文件名） */
  name?: string;
}) {
  const t = useT().docDrawer;
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(
        `/api/docs/read?path=${encodeURIComponent(path)}${repo ? `&repo=${encodeURIComponent(repo)}` : ""}`,
      );
      const j = (await r.json()) as { content?: string; error?: string };
      if (!r.ok || typeof j.content !== "string") {
        setErr(j.error ?? `HTTP ${r.status}`);
        setText(null);
      } else {
        setErr(null);
        setText(j.content);
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path, repo]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  // 实时刷新：任一窗口保存了同一文件 → 重拉内容
  useEffect(
    () =>
      subscribeUpdate("mindmap", (d) => {
        if (d.path && d.path !== path) return;
        if (repo && d.repo && d.repo !== repo) return;
        setRefreshTick((v) => v + 1);
      }),
    [path, repo],
  );

  const display = name || path.split("/").pop() || path;

  return (
    <div className="my-4 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-950">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/60 text-xs">
        <span className="text-amber-600 font-medium truncate">🗺 {display}</span>
        <span className="text-[9px] px-1 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 shrink-0">
          mindmap
        </span>
        <span className="flex-1" />
        {loading && <Loader2 className="w-3 h-3 animate-spin text-zinc-400 shrink-0" />}
        <button
          onClick={() => requestOpenMindMap(path, repo ?? null)}
          title={t.mmOpenEdit}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-blue-600 shrink-0"
        >
          <PencilLine className="w-3 h-3" />
          <span className="hidden sm:inline">{t.mmOpenEdit}</span>
        </button>
      </div>
      {err ? (
        <div className="flex items-center gap-2 text-rose-600 text-xs px-3 py-3">
          <FileWarning className="w-3.5 h-3.5 shrink-0" />
          <span>
            {t.mmLoadFailed(path)}：{err}
          </span>
        </div>
      ) : text === null ? null : (
        <MindMap text={text} className="h-[340px]" />
      )}
    </div>
  );
}
