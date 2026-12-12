/**
 * 排版配置（类似 Typora 的 user.css）：
 * 笔记库根目录下放 `typography.css`，保存后全站 markdown 渲染实时生效。
 * 文件不存在时使用 globals.css 内置默认值。
 */

export const TYPOGRAPHY_PATH = "typography.css";

export const TYPOGRAPHY_TEMPLATE = `/* AI Infra Tutor · Markdown 排版配置
 * 修改保存后全站 markdown 实时生效（保存按钮或自动保存均可）。
 * 可改以下变量，也可直接追加 .prose-tutor 的任意 CSS 规则。
 */
:root {
  /* 正文字号 / 行高 / 字距 */
  --note-font-size: 0.9rem;
  --note-line-height: 1.65;
  --note-letter-spacing: normal;

  /* 字体（取消注释后生效；引号内填本机字体名） */
  /* --note-font-family: "LXGW WenKai", "Noto Serif SC", serif; */

  /* 标题字号 */
  --note-h1-size: 1.4rem;
  --note-h2-size: 1.2rem;
  --note-h3-size: 1.05rem;

  /* 代码字体 */
  /* --note-code-family: ui-monospace, Menlo, monospace; */
}

/* 例：段落下留白更大
   .prose-tutor p { margin: 0.9em 0; }
*/
`;
