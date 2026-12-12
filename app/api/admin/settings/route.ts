import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

export const runtime = "nodejs";

/**
 * 设置页后端：查看/更新应用关键配置（写入 .env.local 并即时刷新 process.env）。
 * 本应用为本地自托管，与 Typora 修改用户配置同级信任；密钥值读取时打码展示。
 */

const MANAGED = {
  authToken: "PROJECT_ANTHROPIC_AUTH_TOKEN",
  apiKey: "PROJECT_ANTHROPIC_API_KEY",
  baseUrl: "PROJECT_ANTHROPIC_BASE_URL",
  model: "PROJECT_ANTHROPIC_MODEL",
  fastModel: "PROJECT_ANTHROPIC_FAST_MODEL",
  libraryPath: "KNOWLEDGE_LIBRARY_PATH",
} as const;

function mask(v?: string): string | null {
  if (!v) return null;
  if (v.length <= 12) return `${v.slice(0, 3)}****`;
  return `${v.slice(0, 7)}…${v.slice(-4)}`;
}

function envPathFile(): string {
  return path.join(process.cwd(), ".env.local");
}

function defaultDataDir(): string {
  const envPath = process.env.DATA_DIR;
  if (envPath && envPath.trim()) {
    return envPath.startsWith("~") ? path.join(os.homedir(), envPath.slice(1)) : path.resolve(envPath);
  }
  return path.join(os.homedir(), "Documents", "ai-infra-tutor-data");
}

export async function GET() {
  const cfg: Record<string, string | null> = {};
  for (const key of Object.values(MANAGED)) cfg[key] = mask(process.env[key]);

  let envFileExists = false;
  try {
    await fs.access(envPathFile());
    envFileExists = true;
  } catch {
    /* not exists */
  }

  return Response.json({
    envFile: envFileExists ? envPathFile() : null,
    masked: cfg,
    hasAuthToken: !!process.env.PROJECT_ANTHROPIC_AUTH_TOKEN,
    hasApiKey: !!process.env.PROJECT_ANTHROPIC_API_KEY,
    baseUrl: process.env.PROJECT_ANTHROPIC_BASE_URL ?? process.env.ANTHROPIC_BASE_URL ?? null,
    model: process.env.PROJECT_ANTHROPIC_MODEL ?? process.env.ANTHROPIC_MODEL ?? null,
    fastModel: process.env.PROJECT_ANTHROPIC_FAST_MODEL ?? process.env.ANTHROPIC_FAST_MODEL ?? null,
    libraryPath: process.env.KNOWLEDGE_LIBRARY_PATH
      ? path.resolve(process.env.KNOWLEDGE_LIBRARY_PATH)
      : path.join(os.homedir(), "Documents", "knowlege_library"),
    dataDir: defaultDataDir(),
  });
}

interface SettingsBody {
  authToken?: string | null;
  apiKey?: string | null;
  baseUrl?: string | null;
  model?: string | null;
  fastModel?: string | null;
  libraryPath?: string | null;
}

/** 值：undefined=不动；""/null=删除该行；其他=设置 */
export async function POST(req: Request) {
  let body: SettingsBody;
  try {
    body = (await req.json()) as SettingsBody;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const updates: Array<{ key: string; remove: boolean; value: string }> = [];
  const pairs: Array<[string | null | undefined, string]> = [
    [body.authToken, MANAGED.authToken],
    [body.apiKey, MANAGED.apiKey],
    [body.baseUrl, MANAGED.baseUrl],
    [body.model, MANAGED.model],
    [body.fastModel, MANAGED.fastModel],
    [body.libraryPath, MANAGED.libraryPath],
  ];
  for (const [v, key] of pairs) {
    if (v === undefined) continue;
    if (v == null || v.trim() === "") {
      updates.push({ key, remove: true, value: "" });
    } else {
      const clean = v.replace(/[\r\n\0]/g, "").trim();
      if (!clean) {
        updates.push({ key, remove: true, value: "" });
        continue;
      }
      updates.push({ key, remove: false, value: clean });
    }
  }
  if (!updates.length) {
    return Response.json({ error: "没有要更新的配置" }, { status: 400 });
  }

  // 读写 .env.local：保留其余行，命中的键替换/追加/删除
  const file = envPathFile();
  let raw: string | null = null;
  try {
    raw = await fs.readFile(file, "utf-8");
  } catch {
    raw = null;
  }
  let lines = raw ? raw.split("\n") : [];
  for (const u of updates) {
    const re = new RegExp(`^\\s*${u.key}=.*$`);
    const hit = lines.findIndex((l) => re.test(l));
    if (u.remove) {
      lines = lines.filter((l) => !re.test(l));
      delete process.env[u.key];
    } else {
      const line = `${u.key}=${u.value}`;
      if (hit >= 0) lines[hit] = line;
      else lines.push(line);
      process.env[u.key] = u.value;
    }
  }
  // 收敛多余空行，保证文件以换行结尾
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
  try {
    await fs.writeFile(file, text, "utf-8");
  } catch (e) {
    return Response.json({ error: `写入 .env.local 失败：${(e as Error).message}` }, { status: 500 });
  }
  return Response.json({ ok: true, saved: updates.map((u) => u.key) });
}
