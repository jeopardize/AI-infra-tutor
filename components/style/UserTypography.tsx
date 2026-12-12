"use client";

/**
 * 用户排版 CSS（typography.css）全局注入。
 * - 笔记库根目录的 typography.css 内容注入为全局 <style>（覆盖 .prose-tutor 变量）。
 * - localStorage 缓存：刷新后先秒应用缓存，后台再校验。
 * - 文件保存后（同页事件 / 跨标签广播）即时重拉 → 全站排版实时更新。
 */
import { useCallback, useEffect, useState } from "react";
import { subscribeUpdate } from "@/lib/docs/live-events";
import { TYPOGRAPHY_PATH } from "@/lib/typography";

const CACHE_KEY = "user-typography-css";

export function UserTypography() {
  const [css, setCss] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return localStorage.getItem(CACHE_KEY);
    } catch {
      return null;
    }
  });

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/docs/read?path=${encodeURIComponent(TYPOGRAPHY_PATH)}`);
      if (r.status === 404) {
        // 配置文件不存在 → 清空用户样式（回到内置默认）
        try {
          localStorage.removeItem(CACHE_KEY);
        } catch {
          /* ignore */
        }
        setCss(null);
        return;
      }
      const j = (await r.json()) as { content?: string };
      if (typeof j.content === "string" && j.content.trim()) {
        try {
          localStorage.setItem(CACHE_KEY, j.content);
        } catch {
          /* ignore */
        }
        setCss(j.content);
      }
    } catch {
      /* 网络失败保留当前样式 */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => subscribeUpdate("typography", () => void load()), [load]);

  if (!css) return null;
  return <style data-user-typography="1">{css}</style>;
}
