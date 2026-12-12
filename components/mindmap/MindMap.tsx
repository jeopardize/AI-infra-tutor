"use client";

/**
 * 思维导图画布：
 * - 布局：根居中，子分支左右两侧；嵌套 flex 自动排版（无需手动算坐标），
 *   渲染后测 DOM 位置画 SVG 贝塞尔连接线。
 * - 交互：拖拽平移、滚轮缩放、节点折叠；editable 时支持点选 + 双击重命名 +
 *   Tab/Enter/Delete/F2 键盘操作，全部改动序列化回大纲文本（onTextChange）。
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CornerDownRight, Crosshair, Plus, Trash2 } from "lucide-react";
import {
  cloneTree,
  findNode,
  parseOutline,
  serializeOutline,
  type MindNode,
} from "@/lib/mindmap/outline";
import { useT } from "@/lib/i18n/context";

const PALETTE = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#f43f5e",
  "#8b5cf6",
  "#06b6d4",
  "#84cc16",
  "#eab308",
];

interface View {
  x: number;
  y: number;
  k: number;
}

const MIN_K = 0.3;
const MAX_K = 2.5;

function clampK(k: number): number {
  return Math.min(MAX_K, Math.max(MIN_K, k));
}

export function MindMap({
  text,
  editable = false,
  onTextChange,
  className = "",
  hint = true,
}: {
  text: string;
  editable?: boolean;
  /** 编辑回调：交互编辑后回传新的大纲文本（全量序列化） */
  onTextChange?: (t: string) => void;
  className?: string;
  /** 底部操作提示（仅 editable） */
  hint?: boolean;
}) {
  const t = useT().docDrawer;
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [tick, setTick] = useState(0); // 布局重测信号（ResizeObserver 触发）

  const root = useMemo(() => parseOutline(text), [text]);

  /* ---------- 根分支左右分配：前半右侧、后半左侧（奇数时右侧多一个） ---------- */
  const rightKids = useMemo(() => {
    const n = root.children.length;
    const rightCount = Math.ceil(n / 2);
    return root.children.slice(0, rightCount);
  }, [root]);
  const leftKids = useMemo(() => {
    const n = root.children.length;
    const rightCount = Math.ceil(n / 2);
    return root.children.slice(rightCount);
  }, [root]);
  /** 左侧分支的调色板起点（接续右侧编号） */
  const leftColorBase = rightKids.length;

  /* ---------- 平移 / 缩放 ---------- */
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  /** 本次按按下是否拖动过（click 在 pointerup 之后触发，需跨阶段保存） */
  const movedRef = useRef(false);

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "BUTTON") return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
    movedRef.current = false;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) movedRef.current = true;
    setView((v) => ({ ...v, x: d.ox + dx, y: d.oy + dy }));
  }
  function onPointerUp() {
    dragRef.current = null;
  }

  // 滚轮缩放（非 passive 才能 preventDefault）
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const k2 = clampK(v.k * Math.exp(-e.deltaY * 0.0012));
      if (k2 === v.k) return;
      const wx = (mx - v.x) / v.k;
      const wy = (my - v.y) / v.k;
      setView({ x: mx - wx * k2, y: my - wy * k2, k: k2 });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /* ---------- 视图居中（挂载时 + 按钮） ---------- */
  const fitView = useCallback(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    const row = rowRef.current;
    if (!wrap || !inner || !row) return;
    const k = viewRef.current.k;
    const ir = inner.getBoundingClientRect();
    const rootEl = inner.querySelector('[data-mm-id="0"]');
    const rr = rootEl?.getBoundingClientRect() ?? row.getBoundingClientRect();
    const cx = (rr.left + rr.right) / 2;
    const cy = (rr.top + rr.bottom) / 2;
    setView((v) => ({
      x: wrap.clientWidth / 2 - (cx - ir.left) / k,
      y: wrap.clientHeight / 2 - (cy - ir.top) / k,
      k: v.k,
    }));
  }, []);

  useEffect(() => {
    // 挂载后把根节点放到画布中心
    const id = requestAnimationFrame(() => fitView());
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- 连接线（渲染后测量 DOM 位置） ---------- */
  const [paths, setPaths] = useState<
    Array<{ d: string; color: string; id: string }>
  >([]);
  const [contentSize, setContentSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const inner = innerRef.current;
    const row = rowRef.current;
    if (!inner || !row) return;
    const k = viewRef.current.k;
    const ir = inner.getBoundingClientRect();
    const rectOf = (id: string) => {
      const el = inner.querySelector(`[data-mm-id="${CSS.escape(id)}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: (r.left - ir.left) / k,
        right: (r.right - ir.left) / k,
        cy: (r.top + r.bottom) / 2 - ir.top,
      };
    };
    const out: Array<{ d: string; color: string; id: string }> = [];
    const connect = (
      parentId: string,
      childId: string,
      color: string,
      side: "left" | "right",
    ) => {
      const p = rectOf(parentId);
      const c = rectOf(childId);
      if (!p || !c) return;
      const sx = side === "right" ? p.right + 4 : p.left - 4;
      const ex = side === "right" ? c.left - 4 : c.right + 4;
      const mid = (sx + ex) / 2;
      out.push({
        d: `M ${sx} ${p.cy} C ${mid} ${p.cy}, ${mid} ${c.cy}, ${ex} ${c.cy}`,
        color,
        id: `${parentId}->${childId}`,
      });
    };
    const walk = (n: MindNode, side: "left" | "right", color: string, rootOffset: number) => {
      if (collapsed.has(n.id)) return;
      n.children.forEach((c, i) => {
        // 根的每个一级分支一种颜色；深层沿用所属分支色
        const cc =
          n.id === "0" ? PALETTE[(rootOffset + i) % PALETTE.length] : color;
        connect(n.id, c.id, cc, side);
        walk(c, side, cc, rootOffset);
      });
    };
    walk(root, "right", "#3b82f6", 0);
    walk({ ...root, children: leftKids }, "left", "#3b82f6", leftColorBase);
    setPaths(out);
    const rr = row.getBoundingClientRect();
    setContentSize({ w: rr.width / k, h: rr.height / k });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, collapsed, editing, tick, leftColorBase]);

  // 布局尺寸变化（字体加载/容器 resize）→ 重测
  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setTick((v) => v + 1));
    ro.observe(row);
    return () => ro.disconnect();
  }, []);

  /* ---------- 可见节点序列（上下方向键导航用） ---------- */
  const visibleIds = useMemo(() => {
    const out: string[] = [];
    const dfs = (n: MindNode) => {
      out.push(n.id);
      if (!collapsed.has(n.id)) for (const c of n.children) dfs(c);
    };
    dfs(root);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, collapsed]);

  /* ---------- 编辑操作：树变更 → 全量序列化回写 ---------- */
  const mutate = useCallback(
    (fn: (r: MindNode) => void, nextEditingId?: string, nextSelected?: string | null) => {
      if (!editable || !onTextChange) return;
      const tree = cloneTree(root);
      fn(tree);
      onTextChange(serializeOutline(tree));
      if (nextEditingId !== undefined) setEditing({ id: nextEditingId, value: "" });
      if (nextSelected !== undefined) setSelected(nextSelected);
    },
    [editable, onTextChange, root],
  );

  const addChild = useCallback(
    (id: string) => {
      mutate(
        (r) => {
          const f = findNode(r, id);
          if (f) f.node.children.push({ id: `${f.node.id}.${f.node.children.length}`, text: "", children: [] });
        },
        `${id}.${findNode(root, id)?.node.children.length ?? 0}`,
        id,
      );
      // 展开被折叠的父节点
      setCollapsed((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [mutate, root],
  );

  const addSibling = useCallback(
    (id: string) => {
      if (id === "0") {
        addChild("0");
        return;
      }
      const f = findNode(root, id);
      const idx = f?.parent ? f.parent.children.findIndex((c) => c.id === id) : -1;
      const newId = f?.parent ? `${f.parent.id}.${idx + 1}` : null;
      if (!f?.parent || !newId) return;
      mutate(
        (r) => {
          const pf = findNode(r, f.parent!.id);
          if (!pf) return;
          const i = pf.node.children.findIndex((c) => c.id === id);
          pf.node.children.splice(i + 1, 0, {
            id: `${pf.node.id}.${i + 1}`,
            text: "",
            children: [],
          });
        },
        newId,
        newId,
      );
    },
    [addChild, mutate, root],
  );

  const removeNode = useCallback(
    (id: string) => {
      if (id === "0") {
        mutate((r) => {
          r.children = [];
          r.text = "";
        }, undefined, "0");
        return;
      }
      setCollapsed((prev) => {
        const next = new Set<string>();
        for (const c of prev) if (c !== id && !c.startsWith(`${id}.`)) next.add(c);
        return next;
      });
      mutate(
        (r) => {
          const f = findNode(r, id);
          if (f?.parent) {
            const i = f.parent.children.findIndex((c) => c.id === id);
            f.parent.children.splice(i, 1);
          }
        },
        undefined,
        findNode(root, id)?.parent?.id ?? null,
      );
    },
    [mutate, root],
  );

  const commitRename = useCallback(
    (id: string, value: string) => {
      const v = value.replace(/\n/g, " ").trimStart();
      mutate(
        (r) => {
          const f = findNode(r, id);
          if (f) f.node.text = v;
        },
        undefined,
        id,
      );
    },
    [mutate],
  );

  /* ---------- 键盘 ---------- */
  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!editable) return;
    if (editing) return; // 重命名输入中不接管
    if (!selected) return;
    const move = (delta: number) => {
      const i = visibleIds.indexOf(selected);
      const j = Math.min(visibleIds.length - 1, Math.max(0, i + delta));
      setSelected(visibleIds[j]);
    };
    if (e.key === "Tab") {
      e.preventDefault();
      addChild(selected);
    } else if (e.key === "Enter") {
      e.preventDefault();
      addSibling(selected);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removeNode(selected);
    } else if (e.key === "F2") {
      e.preventDefault();
      const f = findNode(root, selected);
      if (f) setEditing({ id: selected, value: f.node.text });
    } else if (e.key === "Escape") {
      setSelected(null);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    }
  }

  /* ---------- 节点渲染 ---------- */
  function toggleCollapse(e: React.PointerEvent, id: string) {
    e.stopPropagation();
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function nodeClick(id: string) {
    if (movedRef.current) return;
    if (!editable) return;
    setSelected(id);
    wrapRef.current?.focus({ preventScroll: true });
  }

  function nodeDblClick(id: string) {
    if (movedRef.current) return;
    if (!editable || !onTextChange) return;
    const f = findNode(root, id);
    setEditing({ id, value: f?.node.text ?? "" });
    setSelected(id);
  }

  const NodeCell = ({
    node,
    color,
    side,
    isRoot = false,
  }: {
    node: MindNode;
    color: string;
    side: "left" | "right";
    isRoot?: boolean;
  }) => {
    const isSel = selected === node.id;
    const isEditing = editing?.id === node.id;
    const hasKids = node.children.length > 0;
    const collapsedHere = collapsed.has(node.id);
    const style: CSSProperties = isRoot
      ? { background: "#3b82f6", color: "#fff", borderColor: "#3b82f6" }
      : {
          background: color + "14",
          borderColor: color + (isSel ? "" : "55"),
        };
    return (
      <div
        data-mm-id={node.id}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => nodeClick(node.id)}
        onDoubleClick={() => nodeDblClick(node.id)}
        className={
          "relative px-3 py-1.5 rounded-lg border text-sm whitespace-nowrap max-w-[320px] " +
          (editable ? "cursor-pointer " : "") +
          (isSel ? "ring-2 ring-blue-500 " : "") +
          (node.text ? "" : "opacity-70 ")
        }
        style={style}
      >
        {hasKids && (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed((prev) => {
                const next = new Set(prev);
                if (next.has(node.id)) next.delete(node.id);
                else next.add(node.id);
                return next;
              });
            }}
            title={collapsedHere ? t.mmExpand : t.mmCollapse}
            className={
              "absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border text-[9px] flex items-center justify-center leading-none z-10 " +
              (collapsedHere ? "text-white " : "bg-white dark:bg-zinc-900 ")
            }
            style={{
              [side === "right" ? "right" : "left"]: -8,
              borderColor: color,
              ...(collapsedHere ? { background: color } : {}),
            }}
          >
            {collapsedHere ? node.children.length : "–"
            }
          </button>
        )}
        {isEditing ? (
          <input
            autoFocus
            value={editing.value}
            onChange={(e) => setEditing((p) => (p ? { ...p, value: e.target.value } : p))}
            onBlur={() => {
              if (editing) commitRename(editing.id, editing.value);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                e.preventDefault();
                if (editing) commitRename(editing.id, editing.value);
              } else if (e.key === "Escape") {
                e.preventDefault();
                setEditing(null);
              }
            }}
            style={{ width: `${Math.max(4, editing.value.length + 1)}ch` }}
            className="bg-transparent outline-none border-b border-blue-400 min-w-[4ch]"
          />
        ) : (
          <span className={isRoot ? "font-semibold" : ""}>
            {node.text || (isRoot ? t.mmEmptyRoot : "…")}
          </span>
        )}
      </div>
    );
  };

  const Branch = ({
    node,
    side,
    color,
  }: {
    node: MindNode;
    side: "left" | "right";
    color: string;
  }) => {
    const kids = collapsed.has(node.id) ? [] : node.children;
    return (
      <div
        className="flex items-center"
        style={{ flexDirection: side === "left" ? "row-reverse" : "row" }}
      >
        <NodeCell node={node} color={color} side={side} />
        {kids.length > 0 && (
          <div
            className="flex flex-col justify-center my-0.5"
            style={{ alignItems: side === "left" ? "flex-end" : "flex-start" }}
          >
            {kids.map((c) => (
              <Branch key={c.id} node={c} side={side} color={color} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      ref={wrapRef}
      tabIndex={editable ? 0 : -1}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={
        "relative overflow-hidden outline-none touch-none select-none bg-zinc-50/50 dark:bg-zinc-900/30 " +
        className
      }
    >
      {/* 工具条（editable） */}
      {editable && (
        <div className="absolute left-2 top-2 z-20 flex items-center gap-1 bg-white/90 dark:bg-zinc-900/90 backdrop-blur rounded-lg border border-zinc-200 dark:border-zinc-700 shadow-sm px-1 py-1">
          <button
            disabled={!selected}
            onClick={() => selected && addChild(selected)}
            title={t.mmAddChild}
            className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
          >
            <Plus className="w-4 h-4 text-blue-600" />
          </button>
          <button
            disabled={!selected || selected === "0"}
            onClick={() => selected && addSibling(selected)}
            title={t.mmAddSibling}
            className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
          >
            <CornerDownRight className="w-4 h-4 text-emerald-600" />
          </button>
          <button
            disabled={!selected}
            onClick={() => selected && removeNode(selected)}
            title={t.mmDeleteNode}
            className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30"
          >
            <Trash2 className="w-4 h-4 text-rose-500" />
          </button>
          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-0.5" />
          <button
            onClick={fitView}
            title={t.mmFit}
            className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Crosshair className="w-4 h-4 text-zinc-500" />
          </button>
        </div>
      )}
      {!editable && (
        <button
          onClick={fitView}
          title={t.mmFit}
          className="absolute right-2 top-2 z-20 p-1.5 rounded-md bg-white/85 dark:bg-zinc-900/85 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 shadow-sm"
        >
          <Crosshair className="w-3.5 h-3.5 text-zinc-500" />
        </button>
      )}

      {/* 画布 */}
      <div
        ref={innerRef}
        className="absolute left-0 top-0"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          transformOrigin: "0 0",
        }}
      >
        <svg
          className="absolute overflow-visible pointer-events-none"
          width={Math.max(contentSize.w, 1)}
          height={Math.max(contentSize.h, 1)}
        >
          {paths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          ))}
        </svg>
        <div ref={rowRef} className="relative flex items-center gap-7 w-fit">
          {/* 左分支 */}
          <div className="flex flex-col justify-center items-end">
            {leftKids.map((c, i) => (
              <Branch
                key={c.id}
                node={c}
                side="left"
                color={PALETTE[(leftColorBase + i) % PALETTE.length]}
              />
            ))}
          </div>
          {/* 根 */}
          <NodeCell node={root} color="#3b82f6" side="right" isRoot />
          {/* 右分支 */}
          <div className="flex flex-col justify-center items-start">
            {rightKids.map((c, i) => (
              <Branch key={c.id} node={c} side="right" color={PALETTE[i % PALETTE.length]} />
            ))}
          </div>
        </div>
      </div>

      {/* 空导图提示 */}
      {!root.text && root.children.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-zinc-400 text-sm italic text-center px-6">
            {t.mmEmptyHint}
          </div>
        </div>
      )}

      {/* 底部操作提示 */}
      {editable && hint && (
        <div className="absolute bottom-1.5 left-2 z-20 text-[10px] text-zinc-400 bg-white/70 dark:bg-zinc-900/70 rounded px-1.5 py-0.5 pointer-events-none">
          {t.mmHint}
        </div>
      )}
    </div>
  );
}
