/**
 * 思维导图格式（.mm.md）：
 * 文件整体是一份「缩进大纲」——一行一个节点，每级缩进 2 空格。
 *
 *   AI 基础设施
 *     训练
 *       数据
 *     推理
 *
 * 第一行是中心主题（根节点）。同文件可被 `![导图](xxx.mm.md)` 引用嵌入到
 * 任意 md 笔记中实时渲染；也可在 md 中用 ```mindmap 代码块内联。
 */

export const MINDMAP_EXT_RE = /\.mm\.md$/i;

/** 导图树节点（id 为从根开始的路径索引，如 "0.1.2"） */
export interface MindNode {
  /** 稳定 id：根为 "0"，子级为父 id + "." + 序号 */
  id: string;
  text: string;
  children: MindNode[];
}

/** 缩进单位：每级 2 个空格 */
const INDENT = "  ";

/** 解析大纲文本 → 导图树。空文本返回空根节点。 */
export function parseOutline(text: string): MindNode {
  const lines = text.split("\n");
  const root: MindNode = { id: "0", text: "", children: [] };
  // (缩进列数, 节点) 栈；首行落到根，之后按缩进挂到最近一级
  const stack: { col: number; node: MindNode }[] = [];
  let sawRoot = false;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    const indentMatch = /^[\t ]*/.exec(line);
    const col = indentMatch ? indentMatch[0].replace(/\t/g, "  ").length : 0;
    const nodeText = line.trim();
    if (!sawRoot) {
      root.text = nodeText;
      sawRoot = true;
      stack.length = 0;
      stack.push({ col: 0, node: root });
      continue;
    }
    // 找到缩进比本行小的最近祖先
    while (stack.length > 1 && stack[stack.length - 1].col >= col) stack.pop();
    const parent = stack[stack.length - 1].node;
    const node: MindNode = {
      id: `${parent.id}.${parent.children.length}`,
      text: nodeText,
      children: [],
    };
    parent.children.push(node);
    stack.push({ col, node });
  }
  return root;
}

/** 导图树 → 大纲文本（序列化，操作编辑后回写用） */
export function serializeOutline(root: MindNode): string {
  const out: string[] = [];
  const walk = (n: MindNode, depth: number) => {
    out.push(INDENT.repeat(depth) + n.text.trim().replace(/\n/g, " "));
    for (const c of n.children) walk(c, depth + 1);
  };
  walk(root, 0);
  return out.join("\n") + "\n";
}

/** 深拷贝树并重算 id（保持 "父.序号" 不变式） */
export function cloneTree(root: MindNode): MindNode {
  const walk = (n: MindNode, id: string): MindNode => ({
    id,
    text: n.text,
    children: n.children.map((c, i) => walk(c, `${id}.${i}`)),
  });
  return walk(root, "0");
}

/** 按 id 查节点及其父节点 */
export function findNode(
  root: MindNode,
  id: string,
): { node: MindNode; parent: MindNode | null } | null {
  if (id === "0") return { node: root, parent: null };
  const walk = (n: MindNode): MindNode | null => {
    for (const c of n.children) {
      if (c.id === id) return n; // 返回父
      const hit = walk(c);
      if (hit) return hit;
    }
    return null;
  };
  const parent = walk(root);
  const node = parent?.children.find((c) => c.id === id);
  if (!parent || !node) return null;
  return { node, parent };
}

/** 空导图判断（根无文字且无子节点） */
export function isEmptyTree(root: MindNode): boolean {
  return !root.text.trim() && root.children.length === 0;
}

/** 新建导图的默认模板内容 */
export function defaultMindMapContent(topic = "中心主题"): string {
  return `${topic}\n  分支一\n  分支二\n`;
}

/**
 * 解析相对 src（文档内引用路径）→ 仓库相对路径。
 * 与 DocPane 图片重写同规则：支持 ./ ../ 与绝对仓库路径。
 */
export function resolveLibraryPath(src: string, baseDir: string): string | null {
  if (!src) return null;
  const joined = baseDir ? `${baseDir}/${src}` : src;
  const parts: string[] = [];
  for (const seg of joined.split("/")) {
    if (seg === "." || seg === "") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return parts.length ? parts.join("/") : null;
}
