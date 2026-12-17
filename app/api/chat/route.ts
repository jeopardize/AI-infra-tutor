import { getClient, pickModel, type Mode } from "@/lib/claude/client";
import {
  checkpointContextBlock,
  interviewSystem,
  systemWithCache,
  topicContextBlock,
  tutorSystemPrompt,
  type PromptLang,
} from "@/lib/claude/prompts";
import { loadQuestionBank } from "@/lib/questions/store";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatBody {
  messages: ChatMessage[];
  /** "learn" => 学习答疑； "interview" => 模拟面试 */
  mode: "learn" | "interview";
  speed?: Mode;
  language?: PromptLang;
  /** learn 模式下当前的 topic / checkpoint */
  topicId?: string;
  checkpointId?: string;
  /** 额外上下文文本（如当前题目） */
  context?: string;
  /** interview 模式参数（repo = 按仓面试：注入该仓题库抽样上下文） */
  interview?: {
    level: string;
    focus: string[];
    durationMin: number;
    repo?: string | null;
  };
}

/** 按仓面试：拉取该仓题库，按侧重方向过滤后抽样成参考上下文块 */
async function buildRepoBankBlock(
  repoId: string,
  focus: string[],
  lang: PromptLang,
): Promise<{ repoName: string; block: string } | null> {
  try {
    const { repo, questions } = await loadQuestionBank(repoId);
    if (!questions.length) return null;
    const focused = focus.length ? questions.filter((q) => focus.includes(q.category)) : questions;
    const pool = (focused.length ? focused : questions).slice(0, 40);
    const lines = pool.map(
      (q, i) =>
        `${i + 1}. [${q.category}] ${q.question.zh || q.question.en}\n   要点：${(q.answer.zh || q.answer.en).replace(/\s+/g, " ").slice(0, 220)}`,
    );
    const header =
      lang === "en"
        ? `Bank of repository "${repo.name}" (categories: ${[...new Set(pool.map((q) => q.category))].join(", ")}):`
        : `仓库「${repo.name}」题库（分类：${[...new Set(pool.map((q) => q.category))].join("、")}）：`;
    return { repoName: repo.name, block: header + "\n" + lines.join("\n") };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return new Response("invalid json", { status: 400 });
  }

  if (!body.messages || body.messages.length === 0) {
    return new Response("messages required", { status: 400 });
  }

  const lang: PromptLang = body.language === "en" ? "en" : "zh";

  let systemText: string;
  if (body.mode === "interview") {
    if (!body.interview) {
      return new Response("interview opts required", { status: 400 });
    }
    const repoBank = body.interview.repo
      ? await buildRepoBankBlock(body.interview.repo, body.interview.focus ?? [], lang)
      : null;
    systemText = interviewSystem({ ...body.interview, lang, repoBank: repoBank ?? undefined });
  } else {
    const parts: string[] = [tutorSystemPrompt(lang)];
    if (body.topicId) {
      const header = lang === "en" ? "[Current learning context]" : "【当前学习上下文】";
      parts.push(`\n---\n${header}\n` + topicContextBlock(body.topicId, lang));
    }
    if (body.checkpointId) {
      const header = lang === "en" ? "[Checkpoint details]" : "【当前 checkpoint 详情】";
      parts.push(
        `\n---\n${header}\n` + checkpointContextBlock(body.checkpointId, lang),
      );
    }
    if (body.context?.trim()) {
      const header = lang === "en" ? "[Current question]" : "【当前题目】";
      parts.push(`\n---\n${header}\n${body.context.trim()}`);
    }
    systemText = parts.join("\n");
  }

  let client;
  try {
    client = getClient();
  } catch (e) {
    return new Response((e as Error).message, { status: 500 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const sdkStream = client.messages.stream({
          model: pickModel(body.speed),
          max_tokens: 2048,
          system: systemWithCache(systemText),
          messages: body.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        });

        for await (const event of sdkStream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (e) {
        const msg = `\n\n[error] ${(e as Error).message}`;
        controller.enqueue(encoder.encode(msg));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
