"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eraser,
  FileText,
  Hand,
  Languages,
  List,
  ListTree,
  Loader2,
  PenLine,
  Search,
  Save,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useLang } from "@/lib/i18n/context";

/* ---------- pdf.js CDN 运行时加载（防瘫：不进 node_modules） ---------- */

const PDFJS_VERSION = "3.11.174";
const PDFJS_BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/legacy/build`;

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

let pdfjsPromise: Promise<any> | null = null;

function loadPdfjs(): Promise<any> {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfjsPromise) {
    pdfjsPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `${PDFJS_BASE}/pdf.min.js`;
      s.async = true;
      s.onload = () => {
        const lib = window.pdfjsLib;
        if (lib) {
          lib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`;
          resolve(lib);
        } else {
          pdfjsPromise = null;
          reject(new Error("pdf.js loaded but missing global"));
        }
      };
      s.onerror = () => {
        pdfjsPromise = null;
        reject(new Error("pdf.js CDN load failed"));
      };
      document.head.appendChild(s);
    });
  }
  return pdfjsPromise;
}

/* ---------- 标注数据结构与配色 ---------- */

/** 手写笔迹点（归一化到页面宽高的 0-1，随缩放/换端无损） */
export interface InkPoint {
  x: number;
  y: number;
}

export interface PdfAnnotation {
  id: string;
  page: number;
  /** 归一化矩形（相对页面宽高的 0-1）；kind=ink 时为空 */
  rects: Array<{ x: number; y: number; w: number; h: number }>;
  color: string;
  /** highlight=填充高亮（默认）；underline=下划线；ink=手写笔迹 */
  kind: "highlight" | "underline" | "ink";
  /** kind=ink：一笔的点列 */
  points?: InkPoint[];
  /** kind=ink：线宽（相对页面宽度的归一化值） */
  w?: number;
  quote: string;
  note: string;
  createdAt: number;
}

const COLORS = [
  { value: "#fde047", zh: "黄色", en: "Yellow" },
  { value: "#86efac", zh: "绿色", en: "Green" },
  { value: "#93c5fd", zh: "蓝色", en: "Blue" },
  { value: "#f9a8d4", zh: "粉色", en: "Pink" },
  { value: "#fca5a5", zh: "红色", en: "Red" },
];

function colorAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** 文档内搜索：一个匹配 = 所在页 + 命中区间（可能跨多个文本项，逐项给出子区间） */
interface FindMatch {
  page: number;
  ranges: Array<{ item: number; s: number; e: number }>;
}

/** 清掉文本层里上一轮的搜索标记（文本层内容由 pdf.js 命令式生成，React 不管，DOM 手术安全） */
function clearFindMarks(tl: Element) {
  tl.querySelectorAll("mark.pdf-find-mark, mark.pdf-find-current").forEach((m) => {
    const parent = m.parentNode;
    if (!parent) return;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  });
}

/* ---------- 单页渲染（canvas + 文本层 + 标注层） ---------- */

/** 合并同行重叠矩形（反馈：标点符号区域被涂好几遍导致颜色不均）。
 *  pdf.js 文本层按 span 切分，全角标点的字形框与前文重叠，逐 span 画半透明色会出现深色叠影；
 *  垂直重叠超过一半视为同一行，合并为一个大矩形，保证同一次高亮内颜色均匀。 */
function mergeRects<T extends { x: number; y: number; w: number; h: number }>(rects: T[]): T[] {
  if (rects.length < 2) return rects;
  const sorted = [...rects].sort((a, b) => a.y - b.y || a.x - b.x);
  const out: T[] = [];
  for (const r of sorted) {
    const prev = out[out.length - 1];
    if (prev) {
      const overlap = Math.min(prev.y + prev.h, r.y + r.h) - Math.max(prev.y, r.y);
      const minH = Math.min(prev.h, r.h);
      if (minH > 0 && overlap > minH * 0.5) {
        const right = Math.max(prev.x + prev.w, r.x + r.w);
        const bottom = Math.max(prev.y + prev.h, r.y + r.h);
        prev.x = Math.min(prev.x, r.x);
        prev.y = Math.min(prev.y, r.y);
        prev.w = right - prev.x;
        prev.h = bottom - prev.y;
        continue;
      }
    }
    out.push({ ...r });
  }
  return out;
}

/** 命中检测：点在标注矩形上 → 返回该标注（占位页与渲染页共用） */
function hitAnnotation(
  annotations: PdfAnnotation[],
  pageNo: number,
  nx: number,
  ny: number,
): PdfAnnotation | null {
  return (
    annotations
      .filter((a) => a.page === pageNo)
      .find((a) =>
        a.rects.some((r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h),
      ) ?? null
  );
}

/* ---------- 手写批注（反馈：支持 iPad/触屏在网页端书写批注） ---------- */

/** 手写模式：off=关闭（正常阅读/选择）；draw=书写；erase=橡皮擦 */
export type PenMode = "off" | "draw" | "erase";

/** 点到折线的最小距离平方（viewBox 空间，等比无畸变） */
function distToPolylineSq(px: number, py: number, pts: Array<[number, number]>): number {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    if (i === 0) {
      best = (px - ax) ** 2 + (py - ay) ** 2;
      continue;
    }
    const [bx, by] = pts[i - 1];
    const dx = ax - bx;
    const dy = ay - by;
    const len2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((px - bx) * dx + (py - by) * dy) / len2));
    const cx = bx + t * dx;
    const cy = by + t * dy;
    best = Math.min(best, (px - cx) ** 2 + (py - cy) ** 2);
  }
  return best;
}

/** viewBox 坐标换算：x∈0-1 → 0-100；y∈0-1 → 0-100*ratio（与页面真实比例一致，笔画不变形） */
function inkVB(p: InkPoint, ratio: number): [number, number] {
  return [p.x * 100, p.y * 100 * ratio];
}

/** 笔迹点列 → SVG path d；单点画成一个圆点 */
function inkPathD(points: InkPoint[], ratio: number): string {
  if (!points.length) return "";
  const vb = points.map((p) => inkVB(p, ratio));
  if (vb.length === 1)
    return `M ${vb[0][0].toFixed(2)} ${vb[0][1].toFixed(2)} l 0.01 0`;
  return vb.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
}

/** 命中检测（手写）：点落在某条笔迹附近 → 返回该标注 */
function hitInk(
  annotations: PdfAnnotation[],
  pageNo: number,
  nx: number,
  ny: number,
  ratio: number,
): PdfAnnotation | null {
  const px = nx * 100;
  const py = ny * 100 * ratio;
  for (const a of annotations) {
    if (a.page !== pageNo || (a.kind ?? "highlight") !== "ink" || !a.points?.length) continue;
    const pts = a.points.map((p) => inkVB(p, ratio));
    const r = ((a.w ?? 0.004) * 100) / 2 + 1.2;
    if (distToPolylineSq(px, py, pts) <= r * r) return a;
  }
  return null;
}

/** 橡皮擦：拖拽点附近应删除的手写标注 id（viewBox 半径 2.4 + 半线宽） */
function eraseInkAt(
  annotations: PdfAnnotation[],
  pageNo: number,
  nx: number,
  ny: number,
  ratio: number,
): string[] {
  const px = nx * 100;
  const py = ny * 100 * ratio;
  const out: string[] = [];
  for (const a of annotations) {
    if (a.page !== pageNo || (a.kind ?? "highlight") !== "ink" || !a.points?.length) continue;
    const pts = a.points.map((p) => inkVB(p, ratio));
    const r = 2.4 + ((a.w ?? 0.004) * 100) / 2;
    if (distToPolylineSq(px, py, pts) <= r * r) out.push(a.id);
  }
  return out;
}

/** 标注层（纯视觉）：渲染某页的高亮/下划线矩形与手写笔迹。
 *  渲染页与"滚出视口的占位页"共用（反馈：PDF 位置改变后标注不能跟着消失） */
function AnnotationLayer({
  annotations,
  pageNo,
  ratio = 1.3,
}: {
  annotations: PdfAnnotation[];
  pageNo: number;
  /** 页面真实宽高比（h/w）：笔迹 SVG 的 viewBox 与之同比例 → 画笔粗细不变形 */
  ratio?: number;
}) {
  const pageAnns = annotations.filter((a) => a.page === pageNo);
  const inks = pageAnns.filter((a) => (a.kind ?? "highlight") === "ink");
  const rectAnns = pageAnns.filter((a) => (a.kind ?? "highlight") !== "ink");
  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {rectAnns.map((a) =>
        mergeRects(a.rects).map((r, i) => (
          <div
            key={`${a.id}-${i}`}
            className="absolute rounded-[2px]"
            style={
              (a.kind ?? "highlight") === "underline"
                ? {
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                    background: "transparent",
                    borderBottom: `2.5px solid ${colorAlpha(a.color, 0.95)}`,
                  }
                : {
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                    background: colorAlpha(a.color, 0.38),
                    borderBottom: `2px solid ${colorAlpha(a.color, 0.9)}`,
                  }
            }
          />
        )),
      )}
      {inks.length > 0 && (
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox={`0 0 100 ${100 * ratio}`}
          preserveAspectRatio="none"
        >
          {inks.map((a) => (
            <path
              key={a.id}
              d={inkPathD(a.points ?? [], ratio)}
              fill="none"
              stroke={a.color}
              strokeWidth={(a.w ?? 0.004) * 100}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.92}
            />
          ))}
        </svg>
      )}
    </div>
  );
}

function PdfPageContent({
  pdfjs,
  doc,
  pageNo,
  width,
  annotations,
  onCreate,
  onToggleAnnotation,
  onRatio,
  onTextLayerReady,
  pen,
  penColor,
  penWidth,
  penFingerDraw,
  onInk,
  onEraseStroke,
}: {
  pdfjs: any;
  doc: any;
  pageNo: number;
  width: number;
  annotations: PdfAnnotation[];
  onCreate: (sel: { rects: PdfAnnotation["rects"]; quote: string; x: number; y: number } | null) => void;
  /** 点击命中标注 → 打开编辑气泡；点空白 → 关闭 */
  onToggleAnnotation: (a: PdfAnnotation | null, x: number, y: number) => void;
  /** 页面真实宽高比上报（供占位页用真实比例，而不是 1.3 估算——比例错会让占位页标注/占位高度错位） */
  onRatio?: (pageNo: number, ratio: number) => void;
  /** 文本层（重）渲染完成：文档内搜索要重新往里贴高亮标记 */
  onTextLayerReady?: (pageNo: number) => void;
  /** 手写模式（反馈：iPad/触屏书写批注） */
  pen: PenMode;
  penColor: string;
  penWidth: number;
  /** true=手指也落墨（无手写笔场景）；false=手指不落墨，交给容器手势（单指滚动/双指缩放） */
  penFingerDraw: boolean;
  /** 一笔书写完成 → 提交为 kind=ink 标注 */
  onInk: (pageNo: number, points: InkPoint[]) => void;
  /** 橡皮擦命中 → 删除该笔迹 */
  onEraseStroke: (id: string) => void;
}) {
  const { t } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [rendering, setRendering] = useState(true);
  /** 扫描版页面（无文字层）：没有可选文字 → 改为拖拽框选矩形高亮（反馈：批注无法使用） */
  const [hasText, setHasText] = useState<boolean | null>(null);
  /** 页面真实宽高比（渲染前先用占位值，首次渲染时更新）——笔迹 SVG viewBox 用 */
  const [ratio, setRatio] = useState(1.3);
  const [dragRect, setDragRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const dragStartRef = useRef<{ px: number; py: number; bx: number; by: number; bw: number; bh: number } | null>(null);
  /** 拖拽刚结束 → 吞掉紧随的 click（避免框选后的单击又触发标注气泡命中检测） */
  const suppressClickRef = useRef(false);
  /** 手写：进行中的一笔（点列 + 最近一个 css 点，用于最小间距过滤控数据量） */
  const drawingRef = useRef<{ pts: InkPoint[]; lastCss: { x: number; y: number } } | null>(null);
  /** 橡皮擦拖拽进行中 */
  const erasingRef = useRef(false);
  /** 手写实时画布（提交后清空，笔迹由 SVG 标注层统一渲染） */
  const inkCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: any = null;
    let textTask: any = null;
    setRendering(true);
    (async () => {
      try {
        const page = await doc.getPage(pageNo);
        if (cancelled) return;
        // 渲染倍率 渲染 1.75 上限（扫描页大图解码是首屏慢的主因；1.75 在清晰度/速度间折中）
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const base = page.getViewport({ scale: 1 });
        setRatio(base.height / base.width);
        onRatio?.(pageNo, base.height / base.width);
        const scale = (width * dpr) / base.width;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        canvas.width = vp.width;
        canvas.height = vp.height;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${(vp.height * width) / vp.width}px`;
        renderTask = page.render({ canvasContext: ctx, viewport: vp });
        await renderTask.promise;
        if (cancelled) return;
        // 文本层：支持选择文字生成高亮
        const tl = textRef.current;
        if (tl) {
          tl.innerHTML = "";
          const tc = await page.getTextContent();
          if (cancelled) return;
          setHasText(tc.items.some((it: { str?: string }) => it.str && it.str.trim() !== ""));
          tl.style.setProperty("--scale-factor", String(width / base.width));
          if (typeof pdfjs.renderTextLayer === "function") {
            textTask = pdfjs.renderTextLayer({
              textContentSource: tc,
              container: tl,
              viewport: page.getViewport({ scale: width / base.width }),
            });
            await textTask.promise;
          }
        }
        if (!cancelled) {
          setRendering(false);
          onTextLayerReady?.(pageNo);
        }
      } catch (e) {
        // 渲染被取消（RenderTaskCancelled）不算错误
        const msg = (e as Error)?.message ?? "";
        if (!cancelled && !/cancel/i.test(msg)) setRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTask?.cancel(); } catch { /* ignore */ }
      try { textTask?.cancel(); } catch { /* ignore */ }
    };
  }, [pdfjs, doc, pageNo, width]);

  /* ---------- 手写批注（反馈：iPad/触屏在网页端书写） ---------- */

  /** 准备实时画布上下文（reset=true 重置位图=清空旧笔画，一笔一清） */
  function inkCtx(reset: boolean): CanvasRenderingContext2D | null {
    const canvas = inkCanvasRef.current;
    if (!canvas) return null;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w < 2 || h < 2) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (reset || canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function normPos(e: React.PointerEvent): { nx: number; ny: number; cssX: number; cssY: number; box: DOMRect } | null {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box || box.width < 2) return null;
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)),
      cssX: e.clientX - box.left,
      cssY: e.clientY - box.top,
      box,
    };
  }

  /** 落笔（书写）/按下（橡皮擦）：Pointer Events 统一处理鼠标/手指/Apple Pencil */
  function penDown(e: React.PointerEvent) {
    // 手指导航模式：不拦截，冒泡给滚动容器手势引擎（单指滚动 / 双指缩放）
    if (e.pointerType === "touch" && !penFingerDraw) return;
    e.preventDefault();
    e.stopPropagation();
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const pos = normPos(e);
    if (!pos) return;
    if (pen === "erase") {
      erasingRef.current = true;
      for (const id of eraseInkAt(annotations, pageNo, pos.nx, pos.ny, ratio)) onEraseStroke(id);
      return;
    }
    const ctx = inkCtx(true);
    if (!ctx) return;
    ctx.strokeStyle = penColor;
    ctx.fillStyle = penColor;
    ctx.lineWidth = Math.max(1.2, penWidth * pos.box.width);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // 落笔先画一个圆点（轻点也是一笔）
    ctx.beginPath();
    ctx.arc(pos.cssX, pos.cssY, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    drawingRef.current = {
      pts: [{ x: +pos.nx.toFixed(4), y: +pos.ny.toFixed(4) }],
      lastCss: { x: e.clientX, y: e.clientY },
    };
  }

  function penMove(e: React.PointerEvent) {
    if (pen === "erase") {
      if (!erasingRef.current) return;
      const pos = normPos(e);
      if (!pos) return;
      for (const id of eraseInkAt(annotations, pageNo, pos.nx, pos.ny, ratio)) onEraseStroke(id);
      return;
    }
    const st = drawingRef.current;
    if (!st) return;
    const pos = normPos(e);
    if (!pos) return;
    // 最小间距过滤（<2px 不记点）：控制存储体积，笔迹仍平滑
    const dx = e.clientX - st.lastCss.x;
    const dy = e.clientY - st.lastCss.y;
    if (dx * dx + dy * dy < 4) return;
    const ctx = inkCtx(false);
    if (!ctx) return;
    const prev = { x: st.lastCss.x - pos.box.left, y: st.lastCss.y - pos.box.top };
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pos.cssX, pos.cssY);
    ctx.stroke();
    st.lastCss = { x: e.clientX, y: e.clientY };
    st.pts.push({ x: +pos.nx.toFixed(4), y: +pos.ny.toFixed(4) });
  }

  /** 收笔：清实时画布 → 笔迹交 SVG 标注层渲染并落盘 */
  function penUp() {
    erasingRef.current = false;
    const st = drawingRef.current;
    drawingRef.current = null;
    const canvas = inkCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (st && st.pts.length) onInk(pageNo, st.pts);
  }

  /** 手势被打断（来电/palm 误触等）：丢弃当前笔画，不提交 */
  function penCancel() {
    erasingRef.current = false;
    drawingRef.current = null;
    const canvas = inkCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  /** 选中文字 → 记录待选区（右键菜单里再选「高亮/下划线」；反馈：默认点击不高亮） */
  function selectionRects(): PdfAnnotation["rects"] | null {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return null;
    const rects = Array.from(sel.getRangeAt(0).getClientRects())
      .filter(
        (r) =>
          r.width > 1 &&
          r.height > 1 &&
          r.bottom > box.top &&
          r.top < box.bottom,
      )
      .map((r) => ({
        x: Math.max(0, (r.left - box.left) / box.width),
        y: Math.max(0, (r.top - box.top) / box.height),
        w: Math.min(1, r.width / box.width),
        h: r.height / box.height,
      }));
    return rects.length ? mergeRects(rects) : null;
  }

  function handleMouseUp() {
    if (pen !== "off") return; // 手写模式：选择/框选让位于书写
    // 扫描版页面走拖拽框选（onRectDragEnd），不做文字选区
    if (hasText === false) return;
    // 仅刷新待选区；无选择时清除（不高亮、不清除选区显示）
    const rects = selectionRects();
    onCreate(rects ? { rects, quote: window.getSelection()!.toString().trim(), x: 0, y: 0 } : null);
  }

  /** 扫描版页面（无文字层）：拖拽框选矩形 → 待选区 → 浮动条选高亮/下划线 */
  function onRectDragStart(e: React.MouseEvent) {
    if (e.button !== 0 || hasText !== false || pen !== "off") return;
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    e.preventDefault();
    dragStartRef.current = { px: e.clientX, py: e.clientY, bx: box.left, by: box.top, bw: box.width, bh: box.height };
    suppressClickRef.current = false;
  }
  function onRectDragMove(e: React.MouseEvent) {
    const st = dragStartRef.current;
    if (!st) return;
    const x1 = Math.min(st.px, e.clientX);
    const x2 = Math.max(st.px, e.clientX);
    const y1 = Math.min(st.py, e.clientY);
    const y2 = Math.max(st.py, e.clientY);
    setDragRect({
      x: (x1 - st.bx) / st.bw,
      y: (y1 - st.by) / st.bh,
      w: (x2 - x1) / st.bw,
      h: (y2 - y1) / st.bh,
    });
  }
  function onRectDragEnd(e: React.MouseEvent) {
    const st = dragStartRef.current;
    dragStartRef.current = null;
    const rect = dragRect;
    setDragRect(null);
    if (!st || !rect) return;
    if (rect.w * st.bw < 8 || rect.h * st.bh < 8) return; // 轻点不算框选
    suppressClickRef.current = true;
    onCreate({ rects: [rect], quote: t.docDrawer.pdfRectQuote, x: e.clientX, y: e.clientY });
  }

  /** 右键：有待选区时弹出「高亮/下划线」菜单（拦截浏览器默认菜单） */
  function handleContextMenu(e: React.MouseEvent) {
    if (pen !== "off") return;
    const rects = selectionRects();
    if (!rects) return; // 无选择 → 浏览器默认菜单
    e.preventDefault();
    onCreate({
      rects,
      quote: window.getSelection()!.toString().trim(),
      x: e.clientX,
      y: e.clientY,
    });
  }

  /** 点击命中检测：点在标注矩形/手写笔迹上 → 编辑气泡；点空白 → 关闭 */
  function handleClick(e: React.MouseEvent) {
    if (pen !== "off") return;
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    const nx = (e.clientX - box.left) / box.width;
    const ny = (e.clientY - box.top) / box.height;
    const hit =
      annotations
        .filter((a) => a.page === pageNo)
        .find((a) =>
          a.rects.some(
            (r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h,
          ),
        ) ?? hitInk(annotations, pageNo, nx, ny, ratio);
    onToggleAnnotation(hit ?? null, e.clientX, e.clientY);
  }

  return (
    <div
      ref={wrapRef}
      className={"relative bg-white shadow-md mx-auto " + (pen !== "off" ? "select-none" : "")}
      style={{ width, touchAction: pen !== "off" ? "none" : undefined }}
      onMouseUp={handleMouseUp}
      onContextMenu={handleContextMenu}
      onClick={(e) => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        handleClick(e);
      }}
      onMouseDown={onRectDragStart}
      onMouseMove={onRectDragMove}
      onMouseUpCapture={onRectDragEnd}
    >
      <canvas ref={canvasRef} className="block" />
      {/* 文本层（选择用） */}
      <div ref={textRef} className="pdf-text-layer" />
      {/* 手写层（反馈：iPad/触屏书写）：实时画布在最上层，收笔后清空、笔迹走标注层 */}
      {pen !== "off" && (
        <canvas
          ref={inkCanvasRef}
          className="absolute inset-0 z-30 w-full h-full"
          onPointerDown={penDown}
          onPointerMove={penMove}
          onPointerUp={penUp}
          onPointerCancel={penCancel}
        />
      )}
      {/* 扫描版：拖拽框选预览矩形 */}
      {dragRect && hasText === false && (
        <div
          className="absolute z-30 rounded-[2px] border-2 border-blue-500 bg-blue-500/25 pointer-events-none"
          style={{
            left: `${dragRect.x * 100}%`,
            top: `${dragRect.y * 100}%`,
            width: `${dragRect.w * 100}%`,
            height: `${dragRect.h * 100}%`,
          }}
        />
      )}
      {/* 扫描版提示（一次性显示在该页顶部） */}
      {hasText === false && (
        <div className="absolute left-0 right-0 top-0 z-10 px-3 py-1 text-[10px] text-zinc-400 bg-white/80 dark:bg-zinc-950/70 text-center pointer-events-none">
          {t.docDrawer.pdfScanHint}
        </div>
      )}
      {/* 标注层（纯视觉，点击命中由 handleClick 处理，不挡文字选择） */}
      <AnnotationLayer annotations={annotations} pageNo={pageNo} ratio={ratio} />
      {rendering && (
        <div className="absolute inset-0 flex items-center justify-center text-zinc-300 bg-white/60">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      )}
    </div>
  );
}

/* ---------- 主查看器 ---------- */

/** PDF 目录树节点（递归渲染章节） */
function OutlineNode({
  item,
  depth,
  pathId,
  onJump,
}: {
  item: { title?: string; dest: unknown; items?: unknown[] };
  depth: number;
  pathId: string;
  onJump: (item: { dest: unknown; title?: string }) => void;
}) {
  const kids = Array.isArray(item.items) ? item.items : [];
  return (
    <div>
      <button
        onClick={() => onJump(item)}
        className="w-full text-left py-1 pr-2 text-sm rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 truncate"
        style={{ paddingLeft: 8 + depth * 12 }}
        title={item.title ?? ""}
      >
        {item.title || "—"}
      </button>
      {kids.map((c, i) => (
        <OutlineNode key={`${pathId}-${i}`} item={c as any} depth={depth + 1} onJump={onJump} pathId={`${pathId}-${i}`} />
      ))}
    </div>
  );
}

export function PdfViewer({ path, active = true, repo }: { path: string; active?: boolean; repo?: string | null }) {
  const { t, lang } = useLang();
  const [pdfjs, setPdfjs] = useState<any>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [doc, setDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  /** 文档加载进度（超大 PDF 反馈：无反馈=无响应感） */
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const [width, setWidth] = useState(720);
  const [zoom, setZoom] = useState(1);
  const [visible, setVisible] = useState<Set<number>>(new Set([1]));
  const [color, setColor] = useState(COLORS[0].value);
  const [anns, setAnns] = useState<PdfAnnotation[] | null>(null);
  /** 手写批注模式（反馈：iPad/触屏在网页端书写）：off=正常阅读；draw=书写；erase=橡皮擦 */
  const [penMode, setPenMode] = useState<PenMode>("off");
  /** 笔迹粗细（归一化到页面宽度） */
  const [penWidth, setPenWidth] = useState(0.0035);
  /** 手指行为：true=手指也落墨（无手写笔场景）；false=手指滚动/双指缩放（反馈：书写时手指可上下滚动、双指缩放） */
  const [penFingerDraw, setPenFingerDraw] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "ok" | "err">("idle");
  const [listOpen, setListOpen] = useState(false);
  /** PDF 内置目录（getOutline），面板展示并可跳转（反馈：PDF 需要目录跳转） */
  const [outline, setOutline] = useState<any[] | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const outlinePageCache = useRef<Map<string, number>>(new Map());
  const [pop, setPop] = useState<{ ann: PdfAnnotation; x: number; y: number } | null>(null);
  /** 待选区：已框选文字、等右键/浮动条选择「高亮/下划线」 */
  const [pending, setPending] = useState<{
    page: number;
    rects: PdfAnnotation["rects"];
    quote: string;
  } | null>(null);
  /** 右键菜单位置（null=不显示） */
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  /** 画词翻译（反馈：pdf 支持画词翻译）：选中文字 → 翻译结果浮层 */
  const [transResult, setTransResult] = useState<{ x: number; y: number; text: string } | null>(null);
  const [translating, setTranslating] = useState(false);

  /* ---------- 文档内搜索（反馈：pdf 展示支持搜索） ---------- */
  const [findOpen, setFindOpen] = useState(false);
  const [findQ, setFindQ] = useState("");
  const [findMatches, setFindMatches] = useState<FindMatch[]>([]);
  const [findIdx, setFindIdx] = useState(0);
  /** 全文索引建立进度（首次搜索逐页提取文字层，超大 PDF 需要提示） */
  const [findProgress, setFindProgress] = useState<string | null>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  /** 每页文字索引：strs（按 textContent 项）+ 拼接文本与偏移（短语跨项匹配用）；懒建立 */
  const pageIndexRef = useRef<Map<number, { strs: string[]; offsets: number[]; joined: string }>>(new Map());
  const pageBuildingRef = useRef<Set<number>>(new Set());
  const findMatchesRef = useRef<FindMatch[]>([]);
  const findIdxRef = useRef(0);
  const findQRef = useRef("");
  findMatchesRef.current = findMatches;
  findIdxRef.current = findIdx;
  findQRef.current = findQ;

  const scrollRef = useRef<HTMLDivElement>(null);
  const pageEls = useRef<Record<number, HTMLDivElement | null>>({});
  /** 每页真实宽高比（首次渲染后记录）：占位页用它，比例/标注不再错位（反馈：标注跟随） */
  const pageRatioRef = useRef<Record<number, number>>({});
  const annsRef = useRef<PdfAnnotation[]>([]);
  const dirtyRef = useRef(false);

  /* 加载 pdf.js 与文档 */
  useEffect(() => {
    let cancelled = false;
    let loaded = false;
    let d: any = null;
    setLoadErr(null);
    (async () => {
      try {
        const lib = await loadPdfjs();
        if (cancelled) return;
        setPdfjs(lib);
        const loadingTask = lib.getDocument({
          url: `/api/docs/asset?path=${encodeURIComponent(path)}${repo ? `&repo=${encodeURIComponent(repo)}` : ""}`,
          // 超大扫描版 PDF（反馈：打开慢）：按需取 Range 分片、不要后台拉全文
          disableAutoFetch: true,
          rangeChunkSize: 262144,
        });
        loadingTask.onProgress = (p: { loaded?: number; total?: number }) => {
          if (!cancelled && p.total && p.total > 0) {
            setLoadPct(Math.min(99, Math.round((p.loaded! / p.total) * 100)));
          }
        };
        // 加载兜底：网络悬挂/文件失效（404 不冒泡）时不能一直转圈（反馈：卡死在加载）
        setTimeout(() => {
          if (!cancelled && !loaded) {
            setLoadErr("加载超时：文件可能已被移动/重命名或网络异常，请重试");
          }
        }, 30000);
        d = await loadingTask.promise;
        if (cancelled) return;
        loaded = true;
        setDoc(d);
        setNumPages(d.numPages);
        // 恢复上次阅读位置：页码 + 页内偏移（延迟到骨架布局后；真实页高渲染完成后再校正一次）
        try {
          const saved = JSON.parse(localStorage.getItem(`pdf-pos:${path}`) ?? "null") as
            | { page?: number; offY?: number; zoom?: number }
            | null;
          if (saved?.zoom && saved.zoom >= 0.5 && saved.zoom <= 2.5) setZoom(saved.zoom);
          const sp = Math.min(saved?.page ?? 1, d.numPages);
          const so = saved?.offY ?? 0;
          if (sp > 1 || so > 0) {
            setTimeout(() => restoreScroll(sp, so), 150);
            setTimeout(() => restoreScroll(sp, so), 900);
          }
        } catch {
          /* ignore */
        }
        // 目录：加载失败不应影响主流程
        setOutline(null);
        outlinePageCache.current = new Map();
        d.getOutline().then((o: any[] | null) => setOutline(o)).catch(() => setOutline(null));
      } catch (e) {
        if (!cancelled) setLoadErr((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
      try { d?.destroy?.(); } catch { /* ignore */ }
    };
  }, [path, repo]);

  /* 加载标注 */
  useEffect(() => {
    setAnns(null);
    setDirty(false);
    dirtyRef.current = false;
    fetch(`/api/docs/annotations?path=${encodeURIComponent(path)}${repo ? `&repo=${encodeURIComponent(repo)}` : ""}`)
      .then((r) => r.json())
      .then((j: { annotations?: PdfAnnotation[] }) => {
        setAnns(j.annotations ?? []);
        annsRef.current = j.annotations ?? [];
      })
      .catch(() => setAnns([]));
  }, [path, repo]);

  const updateAnns = useCallback((next: PdfAnnotation[]) => {
    annsRef.current = next;
    setAnns(next);
    setDirty(true);
    dirtyRef.current = true;
  }, []);

  const persist = useCallback(async () => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    setDirty(false);
    setSaveState("saving");
    try {
      const r = await fetch("/api/docs/annotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, annotations: annsRef.current, repo: repo ?? undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      setSaveState("ok");
      setTimeout(() => setSaveState("idle"), 1500);
    } catch {
      dirtyRef.current = true;
      setDirty(true);
      setSaveState("err");
    }
  }, [path, repo]);

  /* 变更后 1.2s 自动保存；卸载时兜底保存 */
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(persist, 1200);
    return () => clearTimeout(timer);
  }, [anns, dirty, persist]);

  useEffect(() => {
    return () => {
      if (dirtyRef.current) {
        fetch("/api/docs/annotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path, annotations: annsRef.current, repo: repo ?? undefined }),
          keepalive: true,
        });
      }
    };
  }, [path, repo]);

  /* 容器宽度 → 页面宽度。
     隐藏（display:none）时 clientWidth=0 → 不能把 width 缩成 280，
     否则显示回来又放大：所有页面画布来回重渲染（反馈：切换 PDF 后全部刷新） */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth - 24;
      if (w > 80) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc]);

  /* 可视页懒渲染 */
  useEffect(() => {
    if (!numPages) return;
    const root = scrollRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        setVisible((prev) => {
          const next = new Set(prev);
          let changed = false;
          for (const en of entries) {
            const p = Number((en.target as HTMLElement).dataset.page);
            if (en.isIntersecting) {
              if (!next.has(p)) { next.add(p); changed = true; }
            } else if (next.has(p)) {
              // 视口外（含 1200px 缓冲外）卸载页面，超大 PDF 不会内存/渲染堆积；
              // 非激活（隐藏标签）时不清除——隐藏容器无几何信息会误判全部不可见，
              // 清掉会导致切回该标签时全部页面重新加载（反馈：切回来变占位图重新渲染）
              if (!active) continue;
              next.delete(p);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      },
      { root, rootMargin: "1200px 0px" },
    );
    Object.values(pageEls.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [numPages, doc, active]);

  const [curPage, setCurPage] = useState(1);
  const curPageRef = useRef(1);
  /** 页内滚动偏移（当前页顶到滚动位置），用于精确还原“上次看到的那一行” */
  const offYRef = useRef(0);

  /* 阅读位置记忆：页码/页内偏移/缩放变化时落盘（反馈：切页面回来应维持之前的状态） */
  useEffect(() => {
    if (!doc) return;
    try {
      localStorage.setItem(`pdf-pos:${path}`, JSON.stringify({ page: curPage, offY: Math.round(offYRef.current), zoom }));
    } catch {
      /* ignore */
    }
  }, [curPage, zoom, doc, path]);

  /** 计算某页顶部在滚动容器内的目标 scrollTop（rect 差值，不受 offsetParent/工具栏高度影响） */
  const pageTopInRoot = useCallback((root: HTMLElement, el: HTMLElement) => {
    return el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
  }, []);

  /** 把滚动容器恢复到 (page, offY)：页顶 + 页内偏移；供进文档与回标签共用 */
  const restoreScroll = useCallback((page: number, offY: number) => {
    const root = scrollRef.current;
    const el = pageEls.current[page];
    if (!root || !el) return;
    root.scrollTop = Math.max(0, pageTopInRoot(root, el) + offY);
    curPageRef.current = page;
    setCurPage(page);
  }, [pageTopInRoot]);

  /** 回到激活状态（false→true，如切标签回来）：恢复离开时的滚动位置
     （display:none 切换/浏览器会丢掉 scrollTop；visibility 也可能在部分容器丢） */
  const wasActiveRef = useRef(true);
  useEffect(() => {
    if (active && !wasActiveRef.current && doc) {
      const root = scrollRef.current;
      if (root && root.scrollHeight > root.clientHeight) {
        restoreScroll(curPageRef.current, offYRef.current);
      }
    }
    wasActiveRef.current = active;
  }, [active, doc, restoreScroll]);

  const setPage = (p: number) => {
    const clamped = Math.min(Math.max(1, p), numPages || 1);
    curPageRef.current = clamped;
    setCurPage(clamped);
    const root = scrollRef.current;
    const el = pageEls.current[clamped];
    if (root && el) {
      // 直接算 scrollTop，不用 scrollIntoView：它可能牵连外层滚动容器、
      // 且 lazily 渲染占位页高度是估算值；立即定位（不平滑），
      // 避免平滑滚动途中相邻页渲染撑高/缩矮导致过冲，落点更准
      const top = pageTopInRoot(root, el);
      root.scrollTop = Math.max(0, top);
    }
  };

  /* 当前页跟踪（反馈：页码显示不随滚动更新）：视口上 1/3 处所在的页；
     同时记录页内偏移（反馈：来回切换要回到上一秒看到的那一行，而不是页顶/首页） */
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !numPages) return;
    let raf = 0;
    const update = () => {
      const rr = root.getBoundingClientRect();
      const y = rr.top + Math.min(rr.height / 3, 200);
      for (const el of Object.values(pageEls.current)) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) {
          const p = Number(el.dataset.page);
          if (root.scrollTop >= 0) {
            // 页内偏移 = 当前滚动位置 − 该页顶的滚动位置（随布局缩放仍能对应）
            offYRef.current = Math.max(0, root.scrollTop - pageTopInRoot(root, el));
          }
          if (p && p !== curPageRef.current) {
            curPageRef.current = p;
            setCurPage(p);
          }
          return;
        }
      }
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [numPages, doc, pageTopInRoot]);

  /* ---------- 触屏手势（反馈：手写时手指上下滚动、双指缩放页面） ----------
   *  挂在滚动容器上：单指=直接滚动（带惯性 fling），双指=pinch 缩放（锚定当前页+页内偏移，
   *  页面重排后不漂移）。仅手写模式且未开「手指书写」时接管 touch；Pencil/鼠标照常落墨。
   *  挂容器而非单页画布：跨页手势/页面懒卸载期间手势不断流。 */
  const touchPtsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panLastRef = useRef<{ x: number; y: number } | null>(null);
  const pinchPrevDistRef = useRef(0);
  const pinchAccumRef = useRef(1);
  const pinchActiveRef = useRef(false);
  const panVelRef = useRef({ x: 0, y: 0 });
  const lastPanAtRef = useRef(0);
  const flingRafRef = useRef(0);
  /** 双指缩放锚点：手势开始时的页与页内偏移；缩放步进后按总倍率还原 */
  const pinchAnchorRef = useRef<{ page: number; offY: number; k: number } | null>(null);

  const gestureOn = () => penMode !== "off" && !penFingerDraw;

  /** 应用一次 pinch 步进（≥4% 才应用一次，避免连续缩放触发整页画布高频重渲染） */
  function applyPinch(k: number) {
    const a = pinchAnchorRef.current;
    setZoom((z) => {
      const nz = Math.min(2.5, Math.max(0.5, z * k));
      return Math.round(nz * 1000) / 1000;
    });
    if (a) a.k *= k;
  }

  function gestureDown(e: React.PointerEvent) {
    if (!gestureOn() || e.pointerType !== "touch") return;
    e.preventDefault();
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
    // 新手势起：停掉上一轮惯性
    if (flingRafRef.current) { cancelAnimationFrame(flingRafRef.current); flingRafRef.current = 0; }
    const pts = touchPtsRef.current;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      panLastRef.current = { x: e.clientX, y: e.clientY };
      lastPanAtRef.current = performance.now();
      panVelRef.current = { x: 0, y: 0 };
    } else {
      panLastRef.current = null;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinchPrevDistRef.current = Math.hypot(a.x - b.x, a.y - b.y);
        pinchAccumRef.current = 1;
        pinchActiveRef.current = true;
        pinchAnchorRef.current = { page: curPageRef.current, offY: offYRef.current, k: 1 };
      } else {
        pinchActiveRef.current = false; // 三指及以上：放弃缩放
      }
    }
  }

  function gestureMove(e: React.PointerEvent) {
    if (!gestureOn() || e.pointerType !== "touch") return;
    const pts = touchPtsRef.current;
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && panLastRef.current && !pinchActiveRef.current) {
      const dx = e.clientX - panLastRef.current.x;
      const dy = e.clientY - panLastRef.current.y;
      panLastRef.current = { x: e.clientX, y: e.clientY };
      const root = scrollRef.current;
      if (root && (dx || dy)) {
        root.scrollLeft -= dx;
        root.scrollTop -= dy;
        // 惯性速度估计（指数平滑，单位 px/ms）
        const now = performance.now();
        const dt = now - lastPanAtRef.current;
        if (dt > 0 && dt < 80) {
          panVelRef.current.x = panVelRef.current.x * 0.6 - (dx / dt) * 0.4;
          panVelRef.current.y = panVelRef.current.y * 0.6 - (dy / dt) * 0.4;
        }
        lastPanAtRef.current = now;
      }
    } else if (pts.size === 2 && pinchActiveRef.current) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 1 && pinchPrevDistRef.current > 1) {
        pinchAccumRef.current *= d / pinchPrevDistRef.current;
        if (pinchAccumRef.current >= 1.04 || pinchAccumRef.current <= 1 / 1.04) {
          applyPinch(pinchAccumRef.current);
          pinchAccumRef.current = 1;
        }
      }
      pinchPrevDistRef.current = d;
    }
  }

  function gestureUp(e: React.PointerEvent) {
    if (!gestureOn() || e.pointerType !== "touch") return;
    if (!touchPtsRef.current.delete(e.pointerId)) return;
    if (touchPtsRef.current.size === 1) {
      // 双指 → 单指：结束缩放，剩余手指转为滚动（重设锚点防跳变）
      if (pinchActiveRef.current) {
        if (pinchAccumRef.current !== 1) { applyPinch(pinchAccumRef.current); pinchAccumRef.current = 1; }
        pinchActiveRef.current = false;
      }
      const rem = [...touchPtsRef.current.values()][0];
      panLastRef.current = { x: rem.x, y: rem.y };
      lastPanAtRef.current = performance.now();
      panVelRef.current = { x: 0, y: 0 };
    } else if (touchPtsRef.current.size === 0) {
      if (pinchActiveRef.current) {
        if (pinchAccumRef.current !== 1) { applyPinch(pinchAccumRef.current); pinchAccumRef.current = 1; }
        pinchActiveRef.current = false;
      }
      panLastRef.current = null;
      // 惯性滚动（iOS 手感）：速度衰减直至近停
      const v = panVelRef.current;
      if (Math.hypot(v.x, v.y) > 0.25) {
        let vX = v.x;
        let vY = v.y;
        const step = () => {
          const root = scrollRef.current;
          if (!root) { flingRafRef.current = 0; return; }
          root.scrollLeft += vX * 16;
          root.scrollTop += vY * 16;
          vX *= 0.93;
          vY *= 0.93;
          if (Math.hypot(vX, vY) > 0.05) flingRafRef.current = requestAnimationFrame(step);
          else flingRafRef.current = 0;
        };
        flingRafRef.current = requestAnimationFrame(step);
      }
    }
  }

  function gestureCancel(e: React.PointerEvent) {
    if (!gestureOn() || e.pointerType !== "touch") return;
    if (!touchPtsRef.current.delete(e.pointerId)) return;
    pinchActiveRef.current = false;
    panLastRef.current = null;
    if (touchPtsRef.current.size === 1) {
      const rem = [...touchPtsRef.current.values()][0];
      panLastRef.current = { x: rem.x, y: rem.y };
    }
  }

  /* 双指缩放步进后：回到手势锚点（页 + 页内偏移×总倍率），页面重排不漂移 */
  useEffect(() => {
    const a = pinchAnchorRef.current;
    if (!a || !doc) return;
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => restoreScroll(a.page, Math.round(a.offY * a.k)));
    });
    return () => cancelAnimationFrame(raf);
  }, [zoom, doc, restoreScroll]);

  /* 卸载兜底：停惯性动画 */
  useEffect(() => () => { if (flingRafRef.current) cancelAnimationFrame(flingRafRef.current); }, []);

  /** 子页回调：null=清除待选区；x/y>0 表示来自右键（打开菜单），否则仅更新待选区 */
  const handlePending = useCallback(
    (
      page: number,
      sel: { rects: PdfAnnotation["rects"]; quote: string; x: number; y: number } | null,
    ) => {
      if (!sel) {
        setPending(null);
        setMenu(null);
        return;
      }
      setPending({ page, rects: sel.rects, quote: sel.quote });
      setMenu(sel.x > 0 || sel.y > 0 ? { x: sel.x, y: sel.y } : null);
    },
    [],
  );

  /** 从待选区创建标注（kind 由菜单/浮动条决定） */
  const createFromPending = useCallback(
    (kind: "highlight" | "underline") => {
      if (!pending) return;
      const a: PdfAnnotation = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        page: pending.page,
        rects: pending.rects,
        color,
        kind,
        quote: pending.quote,
        note: "",
        createdAt: Date.now(),
      };
      updateAnns([...(annsRef.current ?? []), a]);
      window.getSelection()?.removeAllRanges();
      setPending(null);
      setMenu(null);
      setPop(null);
    },
    [pending, color, updateAnns],
  );

  const patchAnnotation = (id: string, patch: Partial<PdfAnnotation>) =>
    updateAnns((annsRef.current ?? []).map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const deleteAnnotation = (id: string) =>
    updateAnns((annsRef.current ?? []).filter((a) => a.id !== id));

  /* ---------- 手写批注提交/撤销 ---------- */

  /** 一笔书写完成 → kind=ink 标注（rects 留空；点列归一化，缩放/换端不变形） */
  const commitInk = useCallback(
    (page: number, points: InkPoint[]) => {
      const a: PdfAnnotation = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        page,
        rects: [],
        color,
        kind: "ink",
        points,
        w: penWidth,
        quote: "",
        note: "",
        createdAt: Date.now(),
      };
      updateAnns([...(annsRef.current ?? []), a]);
    },
    [color, penWidth, updateAnns],
  );

  /** 撤销最近一笔手写 */
  const undoInk = () => {
    const inks = (annsRef.current ?? []).filter((a) => (a.kind ?? "highlight") === "ink");
    if (!inks.length) return;
    const last = inks.reduce((m, a) => (a.createdAt >= m.createdAt ? a : m));
    deleteAnnotation(last.id);
  };

  /** 画词翻译：选中文字 → /api/translate（与网页翻译同管线），结果浮层展示 */
  async function translateSelection(x: number, y: number) {
    if (!pending?.quote || translating) return;
    setTranslating(true);
    try {
      const r = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pending.quote, target: lang === "zh" ? "en" : "zh" }),
      });
      const j = (await r.json()) as { text?: string; error?: string };
      if (!r.ok || !j.text) throw new Error(j.error ?? r.statusText);
      setMenu(null);
      setTransResult({ x, y, text: j.text });
    } catch {
      setMenu(null);
      setTransResult({ x, y, text: t.docDrawer.pdfTranslateFailed });
    } finally {
      setTranslating(false);
    }
  }

  /* ---------- 文档内搜索实现 ---------- */

  const closeFind = () => {
    setFindOpen(false);
    setFindQ("");
    setFindMatches([]);
    setFindIdx(0);
  };

  /** 懒建立某页文字索引（占位防重入；扫描页 strs 为空） */
  async function ensurePageIndex(pageNo: number) {
    const cached = pageIndexRef.current.get(pageNo);
    if (cached) return cached;
    if (pageBuildingRef.current.has(pageNo) || !doc) return null;
    pageBuildingRef.current.add(pageNo);
    try {
      const page = await doc.getPage(pageNo);
      const tc = await page.getTextContent();
      const strs: string[] = [];
      for (const it of tc.items as Array<{ str?: string }>) {
        if (typeof it.str === "string" && it.str) strs.push(it.str);
      }
      const offsets: number[] = [];
      let joined = "";
      strs.forEach((s, i) => {
        if (i > 0) joined += " ";
        offsets.push(joined.length);
        joined += s;
      });
      const entry = { strs, offsets, joined };
      pageIndexRef.current.set(pageNo, entry);
      return entry;
    } catch {
      return null;
    } finally {
      pageBuildingRef.current.delete(pageNo);
    }
  }

  /** 首次搜索把所有页建好索引（超大 PDF 逐页提取，显示进度并让出 UI） */
  async function buildFindIndex(): Promise<boolean> {
    if (!doc || !numPages) return false;
    setFindProgress(`0/${numPages}`);
    let done = 0;
    for (let p = 1; p <= numPages; p++) {
      await ensurePageIndex(p);
      done++;
      if (done % 10 === 0 || done === numPages) {
        setFindProgress(`${done}/${numPages}`);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    setFindProgress(null);
    return true;
  }

  /** 跳到第 i 个匹配：翻页 + 等文本层贴好当前标记后滚到视口上 1/3 处 */
  function gotoFind(i: number, matches: FindMatch[]) {
    if (!matches.length) return;
    const idx = ((i % matches.length) + matches.length) % matches.length;
    setFindIdx(idx);
    const m = matches[idx];
    setPage(m.page);
    const started = Date.now();
    const tryScroll = () => {
      const root = scrollRef.current;
      const mark = pageEls.current[m.page]?.querySelector("mark.pdf-find-current") as HTMLElement | null;
      if (root && mark) {
        const top = mark.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
        root.scrollTop = Math.max(0, top - root.clientHeight / 3);
        return;
      }
      // 页面懒渲染/文本层异步生成需要时间，rAF 轮询直到出现（上限 3s）
      if (Date.now() - started < 3000) requestAnimationFrame(tryScroll);
    };
    requestAnimationFrame(tryScroll);
  }

  /** 把某页的匹配区间贴成文本层 <mark>（span 与文本项按顺序一一对应，空项跨过） */
  function applyFindMarksToPage(pageNo: number) {
    const pageEl = pageEls.current[pageNo];
    const tl = pageEl?.querySelector(".pdf-text-layer");
    if (!tl) return;
    clearFindMarks(tl);
    const q = findQRef.current;
    if (!q.trim()) return;
    const pageMatches = findMatchesRef.current.filter((m) => m.page === pageNo);
    if (!pageMatches.length) return;
    const current = findMatchesRef.current[findIdxRef.current];
    // 按文本项归集子区间（当前匹配的区间要标 current）
    const byItem = new Map<number, Array<{ s: number; e: number; cur: boolean }>>();
    for (const m of pageMatches) {
      for (const r of m.ranges) {
        const arr = byItem.get(r.item) ?? [];
        arr.push({ s: r.s, e: r.e, cur: m === current });
        byItem.set(r.item, arr);
      }
    }
    const spans = Array.from(tl.querySelectorAll("span")).filter((sp) => (sp.textContent ?? "") !== "");
    let sp = 0;
    for (const item of [...byItem.keys()].sort((a, b) => a - b)) {
      while (sp < spans.length && (spans[sp].textContent ?? "") === "") sp++;
      const span = spans[sp];
      sp++;
      if (!span) break;
      const text = span.textContent ?? "";
      const ranges = byItem.get(item)!.sort((a, b) => a.s - b.s);
      const frag = document.createDocumentFragment();
      let last = 0;
      for (const r of ranges) {
        if (r.s < last || r.e > text.length) continue;
        frag.appendChild(document.createTextNode(text.slice(last, r.s)));
        const mark = document.createElement("mark");
        mark.textContent = text.slice(r.s, r.e);
        mark.className = r.cur ? "pdf-find-current" : "pdf-find-mark";
        frag.appendChild(mark);
        last = r.e;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      while (span.firstChild) span.removeChild(span.firstChild);
      span.appendChild(frag);
    }
  }

  /** 清掉所有已渲染页的搜索标记 */
  function clearAllFindMarks() {
    for (const el of Object.values(pageEls.current)) {
      const tl = el?.querySelector(".pdf-text-layer");
      if (tl) clearFindMarks(tl);
    }
  }

  /* 输入变化：先清旧标记，防抖后重算匹配（首次触发全文索引建立） */
  useEffect(() => {
    if (!findOpen) return;
    clearAllFindMarks();
    if (!findQ.trim() || !doc) {
      setFindMatches([]);
      setFindIdx(0);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (pageIndexRef.current.size < numPages) {
        const ok = await buildFindIndex();
        if (cancelled || !ok) return;
      }
      const needle = findQ.toLowerCase();
      const out: FindMatch[] = [];
      for (let p = 1; p <= numPages && out.length < 400; p++) {
        const entry = pageIndexRef.current.get(p);
        if (!entry || !entry.strs.length) continue;
        // 跨项匹配（短语横跨文本项）：在拼接文本里找，再映射回各项子区间
        const lowerJoined = entry.joined.toLowerCase();
        const covered = new Set<number>();
        let gj = 0;
        while (out.length < 400) {
          const at = lowerJoined.indexOf(needle, gj);
          if (at === -1) break;
          const ge = at + needle.length;
          const ranges: FindMatch["ranges"] = [];
          for (let i = 0; i < entry.strs.length; i++) {
            const st = entry.offsets[i];
            const en = st + entry.strs[i].length;
            if (en <= at || st >= ge) continue;
            const s = Math.max(at - st, 0);
            const e = Math.min(ge - st, entry.strs[i].length);
            if (e > s) {
              ranges.push({ item: i, s, e });
              covered.add(i);
            }
          }
          if (ranges.length) out.push({ page: p, ranges });
          gj = ge;
        }
        // 逐项匹配保底（词被 pdf.js 拆进相邻项时，拼接文本反而插入了空格）
        entry.strs.forEach((str, i) => {
          if (covered.has(i)) return;
          const lower = str.toLowerCase();
          let at = 0;
          while (out.length < 400) {
            const hit = lower.indexOf(needle, at);
            if (hit === -1) break;
            out.push({ page: p, ranges: [{ item: i, s: hit, e: hit + needle.length }] });
            at = hit + needle.length;
          }
        });
      }
      if (cancelled) return;
      setFindMatches(out);
      if (out.length) gotoFind(0, out);
      else setFindIdx(0);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findQ, findOpen, doc, numPages]);

  /* 匹配/当前项变化 → 给所有已渲染页重新贴标记 */
  useEffect(() => {
    if (!findOpen || !findQ.trim()) return;
    for (const p of visible) applyFindMarksToPage(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findMatches, findIdx, visible, findOpen]);

  /* 换文档：索引/搜索状态全部作废 */
  useEffect(() => {
    pageIndexRef.current = new Map();
    pageBuildingRef.current = new Set();
    setFindMatches([]);
    setFindIdx(0);
  }, [doc]);

  /* Ctrl/Cmd+F 打开（capture 抢在 DocPane 与浏览器默认查找之前） */
  useEffect(() => {
    if (!active || !doc) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "f" || e.key === "F")) {
        e.preventDefault();
        e.stopPropagation();
        setFindOpen(true);
        setTimeout(() => {
          findInputRef.current?.focus();
          findInputRef.current?.select();
        }, 50);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, doc]);

  /* 全局搜索跳页（笔记库搜索点击 PDF 结果）：文档就绪前先记下，加载后执行 */
  const pendingPageJumpRef = useRef<number | null>(null);
  useEffect(() => {
    const onJump = (e: Event) => {
      const d = (e as CustomEvent).detail as { path?: string; page?: number } | null;
      if (!d?.path || d.path !== path || typeof d.page !== "number") return;
      if (doc) setPage(d.page);
      else pendingPageJumpRef.current = d.page;
    };
    window.addEventListener("doc-find-jump", onJump);
    return () => window.removeEventListener("doc-find-jump", onJump);
  }, [path, doc]);

  useEffect(() => {
    if (doc && pendingPageJumpRef.current !== null) {
      const p = pendingPageJumpRef.current;
      pendingPageJumpRef.current = null;
      setPage(p);
    }
  }, [doc]);

  /** 目录条目 → 页码（dest 可能是命名串或 [ref] 数组；带缓存） */
  async function outlineTargetPage(dest: unknown): Promise<number | null> {
    if (dest == null) return null;
    const key = typeof dest === "string" ? `s:${dest}` : JSON.stringify(dest);
    const cached = outlinePageCache.current.get(key);
    if (cached) return cached;
    try {
      const arr = typeof dest === "string" ? await doc.getDestination(dest) : dest;
      if (!Array.isArray(arr) || arr.length === 0) return null;
      const idx = await doc.getPageIndex(arr[0]);
      if (idx >= 0) {
        outlinePageCache.current.set(key, idx + 1);
        return idx + 1;
      }
      return null;
    } catch {
      return null;
    }
  }

  const jumpOutline = async (item: { dest: unknown; title?: string }) => {
    const p = await outlineTargetPage(item.dest);
    if (p) {
      setPage(p);
      setOutlineOpen(false);
    }
  };

  if (loadErr) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-sm text-zinc-500">
        <span className="text-rose-600">{t.docDrawer.pdfFailed(loadErr)}</span>
        <button
          onClick={() => { pdfjsPromise = null; setLoadErr(null); setDoc(null); }}
          className="px-3 py-1.5 text-xs rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          {t.docDrawer.pdfRetry}
        </button>
      </div>
    );
  }
  if (!doc || anns === null) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-1.5 text-zinc-400 text-sm">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {t.docDrawer.pdfLoading}
        </div>
        {loadPct !== null && (
          <div className="w-48 h-1 rounded bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div className="h-full bg-blue-500 transition-all" style={{ width: `${loadPct}%` }} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col min-h-0 relative">
      {/* 工具条 */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-xs overflow-x-auto shrink-0">
        <button onClick={() => setPage(curPage - 1)} disabled={curPage <= 1}
          className="p-1 rounded disabled:opacity-30 hover:bg-zinc-200 dark:hover:bg-zinc-800">
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="tabular-nums text-zinc-500 shrink-0">
          {curPage}/{numPages}
        </span>
        <button onClick={() => setPage(curPage + 1)} disabled={curPage >= numPages}
          className="p-1 rounded disabled:opacity-30 hover:bg-zinc-200 dark:hover:bg-zinc-800">
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-0.5 shrink-0" />
        <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800" title="缩小">
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="tabular-nums text-zinc-500 shrink-0">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}
          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800" title="放大">
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-0.5 shrink-0" />
        {/* 高亮颜色选择 */}
        {COLORS.map((c) => (
          <button
            key={c.value}
            onClick={() => setColor(c.value)}
            title={lang === "zh" ? c.zh : c.en}
            className={"w-4 h-4 rounded-full border shrink-0 " + (color === c.value ? "ring-2 ring-offset-1 ring-blue-500 border-transparent" : "border-zinc-300 dark:border-zinc-600")}
            style={{ background: c.value }}
          />
        ))}
        <button onClick={() => { window.getSelection()?.removeAllRanges(); }}
          title={t.docDrawer.pdfClearSelection}
          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 shrink-0">
          <Eraser className="w-3.5 h-3.5" />
        </button>
        {/* 手写批注（反馈：iPad/触屏在网页端书写） */}
        <button
          onClick={() => setPenMode((m) => (m === "off" ? "draw" : "off"))}
          title={t.docDrawer.pdfPen}
          className={"px-1.5 py-0.5 rounded border flex items-center gap-1 shrink-0 " +
            (penMode !== "off"
              ? "bg-blue-600 text-white border-blue-600"
              : "border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800")}
        >
          <PenLine className="w-3.5 h-3.5" />
          {t.docDrawer.pdfPen}
        </button>
        {penMode !== "off" && (
          <>
            <button
              onClick={() => setPenMode((m) => (m === "erase" ? "draw" : "erase"))}
              title={t.docDrawer.pdfPenEraser}
              className={"p-1 rounded shrink-0 " +
                (penMode === "erase" ? "bg-blue-600 text-white" : "hover:bg-zinc-200 dark:hover:bg-zinc-800")}
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={undoInk}
              title={t.docDrawer.pdfPenUndo}
              className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            {/* 手指行为切换（反馈：手指滚动/双指缩放 ↔ 手指书写） */}
            <button
              onClick={() => setPenFingerDraw((v) => !v)}
              title={t.docDrawer.pdfPenFingerToggle}
              className={"px-1.5 py-0.5 rounded border flex items-center gap-1 shrink-0 " +
                (penFingerDraw
                  ? "bg-blue-600 text-white border-blue-600"
                  : "border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800")}
            >
              <Hand className="w-3.5 h-3.5" />
              {penFingerDraw ? t.docDrawer.pdfPenFingerDraw : t.docDrawer.pdfPenFingerScroll}
            </button>
            {[
              { w: 0.002, dot: 3, label: t.docDrawer.pdfPenThin },
              { w: 0.0035, dot: 4.5, label: t.docDrawer.pdfPenMedium },
              { w: 0.006, dot: 6.5, label: t.docDrawer.pdfPenThick },
            ].map(({ w, dot, label }) => (
              <button
                key={w}
                onClick={() => setPenWidth(w)}
                title={`${t.docDrawer.pdfPenWidth} · ${label}`}
                className={"w-5 h-5 rounded-full border shrink-0 flex items-center justify-center " +
                  (penWidth === w
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                    : "border-zinc-300 dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800")}
              >
                <span
                  className={"rounded-full " + (penWidth === w ? "bg-blue-600" : "bg-zinc-500 dark:bg-zinc-300")}
                  style={{ width: dot, height: dot }}
                />
              </button>
            ))}
            <span className="text-[10px] text-zinc-400 shrink-0 hidden md:inline">
              {penFingerDraw ? t.docDrawer.pdfPenHintDraw : t.docDrawer.pdfPenHint}
            </span>
          </>
        )}
        {/* 文档内搜索（反馈：pdf 展示支持搜索）；Ctrl/Cmd+F 同效 */}
        <button
          onClick={() => {
            if (findOpen) closeFind();
            else {
              setFindOpen(true);
              setTimeout(() => { findInputRef.current?.focus(); findInputRef.current?.select(); }, 50);
            }
          }}
          title={t.docDrawer.pdfFind}
          className={"p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 shrink-0 " + (findOpen ? "text-blue-600" : "")}
        >
          <Search className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-0.5 shrink-0" />
        <button
          onClick={() => { setOutlineOpen(true); setListOpen(false); }}
          disabled={!outline?.length}
          className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1 shrink-0 disabled:opacity-30"
          title={t.docDrawer.pdfOutline}
        >
          <ListTree className="w-3.5 h-3.5" />
          {t.docDrawer.pdfOutline}
        </button>
        <button onClick={() => { setListOpen(true); setOutlineOpen(false); }}
          className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1 shrink-0">
          <List className="w-3.5 h-3.5" />
          {t.docDrawer.pdfAnnotationList}
          {anns.length > 0 && <span className="text-blue-600">{anns.length}</span>}
        </button>
        <button
          onClick={persist}
          disabled={!dirty || saveState === "saving"}
          className={"px-1.5 py-0.5 rounded flex items-center gap-1 shrink-0 " + (dirty ? "bg-emerald-600 text-white hover:bg-emerald-700" : "text-zinc-400")}
        >
          {saveState === "saving" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {t.common.save}
        </button>
        <span className={"shrink-0 " + (saveState === "err" ? "text-rose-600" : "text-emerald-600")}>
          {saveState === "ok" && t.docDrawer.pdfSaved}
          {saveState === "err" && t.docDrawer.pdfSaveFailed}
          {dirty && saveState === "idle" && <span className="text-amber-600">●</span>}
        </span>
      </div>

      {/* 文档内搜索栏（反馈：pdf 展示支持搜索） */}
      {findOpen && (
        <div className="absolute right-3 top-10 z-50 flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg px-2 py-1.5">
          <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            ref={findInputRef}
            value={findQ}
            onChange={(e) => setFindQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (findMatches.length) gotoFind(e.shiftKey ? findIdx - 1 : findIdx + 1, findMatches);
              } else if (e.key === "Escape") {
                e.preventDefault();
                closeFind();
              }
            }}
            placeholder={t.docDrawer.pdfFindPlaceholder}
            className="w-40 sm:w-56 text-xs bg-transparent outline-none"
          />
          {findProgress ? (
            <span className="text-[10px] text-zinc-400 shrink-0 tabular-nums">
              <Loader2 className="w-3 h-3 inline animate-spin" /> {t.docDrawer.pdfFindIndexing(findProgress)}
            </span>
          ) : findQ.trim() ? (
            <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
              {findMatches.length ? `${findIdx + 1}/${findMatches.length}` : t.docDrawer.pdfFindNone}
            </span>
          ) : null}
          <button
            onClick={() => findMatches.length && gotoFind(findIdx - 1, findMatches)}
            disabled={!findMatches.length}
            className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
            title={t.docDrawer.pdfFindPrev}
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => findMatches.length && gotoFind(findIdx + 1, findMatches)}
            disabled={!findMatches.length}
            className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
            title={t.docDrawer.pdfFindNext}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button onClick={closeFind} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800" title={t.common.close}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 页面滚动区（手写模式下容器也禁原生触摸：单指滚动/双指缩放由手势引擎接管） */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto min-h-0 bg-zinc-100 dark:bg-zinc-900"
        style={{ touchAction: penMode !== "off" ? "none" : undefined }}
        onPointerDown={gestureDown}
        onPointerMove={gestureMove}
        onPointerUp={gestureUp}
        onPointerCancel={gestureCancel}
        onScroll={() => {
          setMenu(null);
          setPending(null);
          setTransResult(null);
          // 正在编辑批注输入框时不关闭气泡：iPad 上聚焦输入框会触发容器滚动，
          // 一律关闭会导致批注无法输入、无法保存（反馈：高亮后批注无法保存）
          setPop((p) => (p && document.activeElement instanceof HTMLTextAreaElement ? p : null));
        }}>
        <div className="py-3 flex flex-col" style={{ width: width * zoom + 24, margin: "0 auto", maxWidth: "none" }}>
          {Array.from({ length: numPages }, (_, i) => (
            <div
              key={i + 1}
              data-page={i + 1}
              ref={(el) => { pageEls.current[i + 1] = el; }}
              className="shrink-0"
            >
              {visible.has(i + 1) ? (
                <PdfPageContent
                  pdfjs={pdfjs}
                  doc={doc}
                  pageNo={i + 1}
                  width={width * zoom}
                  annotations={anns}
                  onCreate={(sel) => handlePending(i + 1, sel)}
                  onToggleAnnotation={(a, x, y) => setPop(a ? { ann: a, x, y } : null)}
                  onRatio={(p, r) => { pageRatioRef.current[p] = r; }}
                  onTextLayerReady={applyFindMarksToPage}
                  pen={penMode}
                  penColor={color}
                  penWidth={penWidth}
                  penFingerDraw={penFingerDraw}
                  onInk={commitInk}
                  onEraseStroke={deleteAnnotation}
                />
              ) : (
                /* 占位页（反馈：位置改变后标注不能消失）：
                   - 高度用该页真实宽高比（渲染过一次后记录），不再是 1.3 估算 → 滚动/翻页落点准
                   - 仍渲染标注层（含手写笔迹）并支持点击命中，标注在占位页上也持续可见 */
                <div
                  className="relative bg-white shadow-md mx-auto flex items-center justify-center text-zinc-300"
                  style={{ width: width * zoom, height: width * zoom * (pageRatioRef.current[i + 1] ?? 1.3) }}
                  onClick={(e) => {
                    if (!anns.some((a) => a.page === i + 1)) return;
                    const box = e.currentTarget.getBoundingClientRect();
                    const nx = (e.clientX - box.left) / box.width;
                    const ny = (e.clientY - box.top) / box.height;
                    const r = pageRatioRef.current[i + 1] ?? 1.3;
                    const hit = hitAnnotation(anns, i + 1, nx, ny) ?? hitInk(anns, i + 1, nx, ny, r);
                    setPop(hit ? { ann: hit, x: e.clientX, y: e.clientY } : null);
                  }}
                >
                  <AnnotationLayer annotations={anns} pageNo={i + 1} ratio={pageRatioRef.current[i + 1] ?? 1.3} />
                  <FileText className="w-6 h-6" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 右键菜单：高亮 / 下划线 / 取消 */}
      {menu && pending && (
        <div
          className="fixed z-[60] w-36 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-1 text-sm"
          style={{
            left: Math.min(menu.x, (typeof window !== "undefined" ? window.innerWidth : 800) - 160),
            top: Math.min(menu.y, (typeof window !== "undefined" ? window.innerHeight : 600) - 140),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => createFromPending("highlight")}
            className="w-full text-left px-3 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
          >
            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: colorAlpha(color, 0.6) }} />
            {t.docDrawer.pdfHighlight}
          </button>
          <button
            onClick={() => createFromPending("underline")}
            className="w-full text-left px-3 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
          >
            <span className="w-3 h-0.5 rounded inline-block" style={{ background: color }} />
            {t.docDrawer.pdfUnderline}
          </button>
          <button
            onClick={() => translateSelection(menu!.x, menu!.y)}
            disabled={translating}
            className="w-full text-left px-3 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 disabled:opacity-50"
          >
            {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5 text-violet-500" />}
            {t.docDrawer.pdfTranslate}
          </button>
          <button
            onClick={() => {
              window.getSelection()?.removeAllRanges();
              setPending(null);
              setMenu(null);
            }}
            className="w-full text-left px-3 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
          >
            {t.docDrawer.pdfClearSelection}
          </button>
        </div>
      )}

      {/* 待选区浮动条（触屏长按无法右键时的入口；桌面端选择后也可用） */}
      {pending && !menu && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-2 py-1.5 rounded-full bg-zinc-900/90 dark:bg-zinc-800 text-white shadow-xl text-xs">
          <span className="px-1 text-zinc-300 truncate max-w-[180px] hidden sm:inline">
            {pending.quote.slice(0, 24)}…
          </span>
          <button
            onClick={() => createFromPending("highlight")}
            className="px-2.5 py-1 rounded-full bg-yellow-400 text-zinc-900 hover:bg-yellow-300 font-medium"
          >
            {t.docDrawer.pdfHighlight}
          </button>
          <button
            onClick={() => createFromPending("underline")}
            className="px-2.5 py-1 rounded-full bg-blue-500 hover:bg-blue-400"
          >
            {t.docDrawer.pdfUnderline}
          </button>
          <button
            onClick={() => translateSelection(window.innerWidth / 2 - 100, window.innerHeight / 2 - 60)}
            disabled={translating}
            title={t.docDrawer.pdfTranslate}
            className="px-2 py-1 rounded-full hover:bg-zinc-700 shrink-0"
          >
            {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => {
              window.getSelection()?.removeAllRanges();
              setPending(null);
            }}
            className="p-1 rounded-full hover:bg-zinc-700"
            title={t.docDrawer.pdfClearSelection}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 画词翻译结果浮层 */}
      {transResult && (
        <div
          className="fixed z-[60] w-72 max-w-[80vw] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-2.5 text-xs"
          style={{
            left: Math.min(transResult.x, (typeof window !== "undefined" ? window.innerWidth : 800) - 320),
            top: Math.min(transResult.y, (typeof window !== "undefined" ? window.innerHeight : 600) - 180),
          } as CSSProperties}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1 mb-1 text-zinc-400">
            <Languages className="w-3.5 h-3.5 text-violet-500" />
            <span>{t.docDrawer.pdfTranslate}</span>
            <button
              onClick={() => setTransResult(null)}
              className="ml-auto p-0.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title={t.common.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="whitespace-pre-wrap break-words text-zinc-700 dark:text-zinc-200">{transResult.text}</div>
        </div>
      )}

      {/* 标注编辑气泡 */}
      {pop && (
        <div
          className="fixed z-[60] w-64 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-2.5"
          style={{
            left: Math.min(pop.x, (typeof window !== "undefined" ? window.innerWidth : 800) - 280),
            top: Math.min(pop.y, (typeof window !== "undefined" ? window.innerHeight : 600) - 200),
          } as CSSProperties}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1 mb-1.5">
            {(pop.ann.kind ?? "highlight") !== "ink" && (
              <div className="flex rounded-md border border-zinc-300 dark:border-zinc-700 overflow-hidden mr-1">
                <button
                  onClick={() => patchAnnotation(pop.ann.id, { kind: "highlight" })}
                  className={"px-1.5 py-0.5 " + ((pop.ann.kind ?? "highlight") === "highlight" ? "bg-blue-600 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800")}
                >
                  {t.docDrawer.pdfHighlight}
                </button>
                <button
                  onClick={() => patchAnnotation(pop.ann.id, { kind: "underline" })}
                  className={"px-1.5 py-0.5 " + (pop.ann.kind === "underline" ? "bg-blue-600 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800")}
                >
                  {t.docDrawer.pdfUnderline}
                </button>
              </div>
            )}
            {(pop.ann.kind ?? "highlight") === "ink" && (
              <span className="mr-1 text-[10px] text-zinc-400">✍️ {t.docDrawer.pdfInkLabel}</span>
            )}
            {COLORS.map((c) => (
              <button
                key={c.value}
                onClick={() => patchAnnotation(pop.ann.id, { color: c.value })}
                className={"w-4 h-4 rounded-full border " + (pop.ann.color === c.value ? "ring-2 ring-offset-1 ring-blue-500 border-transparent" : "border-zinc-300 dark:border-zinc-600")}
                style={{ background: c.value }}
              />
            ))}
            <button
              onClick={() => { deleteAnnotation(pop.ann.id); setPop(null); }}
              className="ml-auto p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-zinc-400 hover:text-rose-600"
              title={t.docDrawer.pdfDeleteAnnotation}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {pop.ann.quote && (
            <div className="text-[10px] text-zinc-400 line-clamp-2 mb-1">{pop.ann.quote}</div>
          )}
          <textarea
            value={pop.ann.note}
            onChange={(e) => {
              // pop.ann 是打开气泡时的快照，必须同步更新 pop 本体，否则受控 input 的值永远不变、无法输入
              patchAnnotation(pop.ann.id, { note: e.target.value });
              const v = e.target.value;
              setPop((p) => (p && p.ann.id === pop.ann.id ? { ...p, ann: { ...p.ann, note: v } } : p));
            }}
            placeholder={t.docDrawer.pdfNotePlaceholder}
            className="w-full h-16 text-xs p-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 resize-none outline-none focus:border-blue-500"
          />
        </div>
      )}

      {/* PDF 目录（章节大纲）面板 */}
      {outlineOpen && (
        <>
          <div className="absolute inset-0 z-40 bg-black/20" onClick={() => setOutlineOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 z-50 w-72 max-w-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-3 h-10 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium shrink-0">
              <span className="flex items-center gap-1.5">
                <ListTree className="w-3.5 h-3.5" />
                {t.docDrawer.pdfOutline}
              </span>
              <button onClick={() => setOutlineOpen(false)} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {(outline ?? []).length === 0 && (
                <div className="text-xs text-zinc-400 text-center py-6">{t.docDrawer.pdfNoOutline}</div>
              )}
              {(outline ?? []).map((it, i) => (
                <OutlineNode key={`o-${i}`} item={it} pathId={`o-${i}`} depth={0} onJump={jumpOutline} />
              ))}
            </div>
          </div>
        </>
      )}

      {/* 标注列表面板 */}
      {listOpen && (
        <>
          <div className="absolute inset-0 z-40 bg-black/20" onClick={() => setListOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 z-50 w-72 max-w-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-3 h-10 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium shrink-0">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                {t.docDrawer.pdfAnnotationList}（{anns.length}）
              </span>
              <button onClick={() => setListOpen(false)} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {anns.length === 0 && (
                <div className="text-xs text-zinc-400 text-center py-6">{t.docDrawer.pdfNoAnnotations}</div>
              )}
              {anns.map((a) => (
                <button
                  key={a.id}
                  onClick={() => { setPage(a.page); setListOpen(false); }}
                  className="w-full text-left p-2 rounded border border-zinc-200 dark:border-zinc-800 hover:border-blue-400 text-xs"
                  style={{ borderLeft: `3px solid ${a.color}` }}
                >
                  <div className="text-zinc-400 mb-0.5">P{a.page}</div>
                  {a.quote && <div className="line-clamp-2 text-zinc-600 dark:text-zinc-300">{a.quote}</div>}
                  {(a.kind ?? "highlight") === "ink" && (
                    <div className="line-clamp-2 text-zinc-600 dark:text-zinc-300">
                      ✍️ {t.docDrawer.pdfInkLabel}
                    </div>
                  )}
                  {a.note && <div className="mt-1 text-blue-600 dark:text-blue-400 line-clamp-2">📝 {a.note}</div>}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
