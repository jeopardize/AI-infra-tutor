/**
 * 跨标签/跨窗口的"内容已更新"事件。
 * - 同窗口：CustomEvent（"live:<kind>:updated"）
 * - 跨浏览器标签：BroadcastChannel（"live-<kind>"，不支持时忽略）
 * 用途：导图 .mm.md 保存后 → 各处内嵌渲染实时刷新；typography.css 保存后 → 全站排版即时生效。
 */

export type LiveKind = "mindmap" | "typography";

export interface LiveDetail {
  path?: string;
  repo?: string | null;
  mtime?: number;
}

function channel(kind: LiveKind): BroadcastChannel | null {
  try {
    return new BroadcastChannel(`live-${kind}`);
  } catch {
    return null;
  }
}

/** 广播一次更新（保存成功后调用） */
export function broadcastUpdate(kind: LiveKind, detail: LiveDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(`live:${kind}:updated`, { detail }));
  channel(kind)?.postMessage(detail);
}

/** 订阅更新；返回清理函数。回调可通过返回 false 表示本次与自己无关（仍会继续监听） */
export function subscribeUpdate(
  kind: LiveKind,
  cb: (detail: LiveDetail) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const onEvt = (e: Event) => cb((e as CustomEvent<LiveDetail>).detail ?? {});
  const bc = channel(kind);
  const onMsg = (e: MessageEvent) => cb((e.data ?? {}) as LiveDetail);
  window.addEventListener(`live:${kind}:updated`, onEvt);
  bc?.addEventListener("message", onMsg);
  return () => {
    window.removeEventListener(`live:${kind}:updated`, onEvt);
    bc?.removeEventListener("message", onMsg);
    bc?.close();
  };
}

/** 请求打开某个导图文件（嵌入视图的"打开编辑"按钮 → 笔记库页监听） */
export function requestOpenMindMap(path: string, repo?: string | null): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("live:mindmap:open", { detail: { path, repo } }));
}
