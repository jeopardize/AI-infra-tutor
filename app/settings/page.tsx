"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import {
  FileText,
  FolderGit2,
  KeyRound,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  UserRound,
} from "lucide-react";
import { useT } from "@/lib/i18n/context";
import { TYPOGRAPHY_PATH, TYPOGRAPHY_TEMPLATE } from "@/lib/typography";
import { broadcastUpdate } from "@/lib/docs/live-events";
import { serverLoadResumeData } from "@/lib/resume";

/* ---------------- 排版预览样例 ---------------- */
const SAMPLE_MD = `# 排版预览 Headline

## 二级标题 Subheading

正文段落：字号、行高、字距与字体都会实时变化，保存后对**全站 markdown** 生效，包括笔记、学习页与答题解析。

- 列表项：支持 GFM
- \`行内代码\` 与 **加粗**、*斜体*

> 引用块样例：字体调整后这里也会跟着变。

\`\`\`bash
echo "代码块字体 --note-code-family"
\`\`\`
`;

/* ---------------- API 配置响应 ---------------- */
interface SettingsResp {
  envFile: string | null;
  masked: Record<string, string | null>;
  hasAuthToken: boolean;
  hasApiKey: boolean;
  baseUrl: string | null;
  model: string | null;
  fastModel: string | null;
  libraryPath: string;
  dataDir: string;
}

interface RepoMeta {
  id: string;
  name: string;
  remote: string;
  root: string;
  managed: boolean;
  exists: boolean;
  isRepo: boolean;
}

export default function SettingsPage() {
  const t = useT();
  return (
    <div className="h-[calc(100dvh-var(--nav-h,3.5rem))] overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-zinc-500" /> {t.settings.title}
          </h1>
          <p className="text-xs text-zinc-500 mt-1 leading-5">{t.settings.subtitle}</p>
        </div>
        <TypographySection />
        <ResumeSection />
        <LibrarySection />
        <ApiSection />
      </div>
    </div>
  );
}

/* ================= MD 笔记排版（typography.css） ================= */

function TypographySection() {
  const t = useT().settings;
  const [saved, setSaved] = useState<string | null>(null); // null = 尚未创建
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch(`/api/docs/read?path=${encodeURIComponent(TYPOGRAPHY_PATH)}`)
      .then(async (r) => {
        if (r.status === 404) {
          setSaved(null);
          setDraft(TYPOGRAPHY_TEMPLATE);
          return;
        }
        const j = (await r.json()) as { content?: string; error?: string };
        if (r.ok && typeof j.content === "string") {
          setSaved(j.content);
          setDraft(j.content);
        } else {
          setSaved(null);
          setDraft(TYPOGRAPHY_TEMPLATE);
        }
      })
      .catch(() => {
        setSaved(null);
        setDraft(TYPOGRAPHY_TEMPLATE);
      })
      .finally(() => setLoading(false));
  }, []);

  const dirty = saved !== null ? draft !== saved : draft.trim() !== TYPOGRAPHY_TEMPLATE.trim();

  const save = useCallback(async () => {
    setSaving(true);
    setMsg(null);
    try {
      const r = await fetch("/api/docs/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: TYPOGRAPHY_PATH, content: draft }),
      });
      const j = (await r.json()) as { error?: string; mtime?: number };
      if (!r.ok) {
        setMsg({ kind: "err", text: t.saveFailed(j.error ?? r.statusText) });
        return;
      }
      setSaved(draft);
      // 全站实时生效：UserTypography 监听该事件重拉文件
      broadcastUpdate("typography", { path: TYPOGRAPHY_PATH, mtime: j.mtime });
      setMsg({ kind: "ok", text: t.typoSaved });
    } catch (e) {
      setMsg({ kind: "err", text: t.saveFailed((e as Error).message) });
    } finally {
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, t]);

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
      <header className="flex items-start gap-2">
        <Palette className="w-5 h-5 text-fuchsia-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold">{t.typoTitle}</h2>
          <p className="text-xs text-zinc-500 mt-0.5 leading-5">{t.typoDesc}</p>
        </div>
      </header>

      {loading ? (
        <div className="text-xs text-zinc-500 flex items-center gap-2 py-6 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> {t.loading}
        </div>
      ) : (
        <>
          {saved === null && (
            <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
              {t.typoEmptyHint}
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
              className="h-80 p-3 text-xs font-mono leading-relaxed rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 outline-none focus:border-blue-500 resize-none"
            />
            <div className="h-80 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/50 p-4">
              <div className="prose-tutor">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                  {SAMPLE_MD}
                </ReactMarkdown>
              </div>
            </div>
          </div>
          {/* 未保存的草稿仅在本页作为实时预览应用；保存后写入文件、全站生效 */}
          {dirty && !loading && <style>{draft}</style>}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => void save()}
              disabled={saving || !dirty}
              className="px-3 py-1.5 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {t.common.save}
            </button>
            <button
              onClick={() => setDraft(TYPOGRAPHY_TEMPLATE)}
              className="px-3 py-1.5 text-xs rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.typoReset}
            </button>
            <span className={"text-xs " + (dirty ? "text-amber-600" : "text-zinc-400")}>
              {dirty ? t.typoDirtyHint : t.typoCleanHint}
            </span>
            {msg && (
              <span className={"text-xs " + (msg.kind === "ok" ? "text-emerald-600" : "text-rose-600")}>
                {msg.text}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/* ================= 简历 ================= */

function ResumeSection() {
  const t = useT().settings;
  const [info, setInfo] = useState<{ name: string; jobTarget: string; works: number } | null>(
    null,
  );
  useEffect(() => {
    serverLoadResumeData()
      .then((d) =>
        setInfo({
          name: d.personalInfo.name,
          jobTarget: d.personalInfo.jobTarget,
          works: d.workExperience.length,
        }),
      )
      .catch(() => setInfo(null));
  }, []);

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
      <header className="flex items-start gap-2">
        <UserRound className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold">{t.resumeTitle}</h2>
          <p className="text-xs text-zinc-500 mt-0.5 leading-5">{t.resumeDesc}</p>
        </div>
      </header>
      <div className="flex items-center gap-3 flex-wrap text-sm">
        {info === null ? (
          <span className="text-xs text-zinc-400 flex items-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t.loading}
          </span>
        ) : (
          <span className="text-xs text-zinc-600 dark:text-zinc-300">
            {info.name ? (
              <>
                <FileText className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-zinc-400" />
                <strong>{info.name}</strong>
                {info.jobTarget ? ` · ${info.jobTarget}` : ""}
                {` · ${t.resumeWorks(info.works)}`}
              </>
            ) : (
              <em className="text-zinc-400">{t.resumeEmpty}</em>
            )}
          </span>
        )}
        <span className="flex-1" />
        <Link
          href="/resume"
          className="px-3 py-1.5 text-xs rounded-md bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1.5"
        >
          {t.resumeOpen}
        </Link>
      </div>
    </section>
  );
}

/* ================= 笔记库管理 ================= */

function LibrarySection() {
  const t = useT().settings;
  const [repos, setRepos] = useState<RepoMeta[] | null>(null);

  useEffect(() => {
    fetch("/api/docs/repos")
      .then(async (r) => {
        const j = (await r.json()) as { repos?: RepoMeta[] };
        setRepos(j.repos ?? []);
      })
      .catch(() => setRepos([]));
  }, []);

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
      <header className="flex items-start gap-2">
        <FolderGit2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold">{t.libTitle}</h2>
          <p className="text-xs text-zinc-500 mt-0.5 leading-5">{t.libDesc}</p>
        </div>
      </header>
      {repos === null ? (
        <div className="text-xs text-zinc-500 flex items-center gap-2 py-3 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> {t.loading}
        </div>
      ) : repos.length === 0 ? (
        <div className="text-xs text-zinc-400 italic">{t.libEmpty}</div>
      ) : (
        <div className="space-y-1.5">
          {repos.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-sm"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate flex items-center gap-1.5">
                  <span className="truncate">{r.name}</span>
                  {r.exists && r.isRepo && (
                    <span className="text-[9px] px-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 shrink-0">
                      git
                    </span>
                  )}
                  {!r.exists && (
                    <span className="text-[9px] px-1 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-600 shrink-0">
                      {t.libMissing}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-zinc-400 font-mono truncate" title={r.root}>
                  {r.root}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <Link
          href="/library"
          className="px-3 py-1.5 text-xs rounded-md bg-amber-600 text-white hover:bg-amber-700 flex items-center gap-1.5"
        >
          <FolderGit2 className="w-3.5 h-3.5" /> {t.libManage}
        </Link>
      </div>
    </section>
  );
}

/* ================= API Key 与模型 ================= */

function ApiSection() {
  const t = useT().settings;
  const [cfg, setCfg] = useState<SettingsResp | null>(null);
  const [form, setForm] = useState({ authToken: "", apiKey: "", baseUrl: "", model: "", fastModel: "", libraryPath: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/settings");
      setCfg((await r.json()) as SettingsResp);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setMsg(null);
    try {
      const body: Record<string, string> = {};
      for (const k of Object.keys(form) as Array<keyof typeof form>) {
        const v = form[k].trim();
        if (v) body[k] = v;
      }
      if (!Object.keys(body).length) {
        setMsg({ kind: "err", text: t.apiNothingToSave });
        return;
      }
      const r = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = (await r.json()) as { error?: string; saved?: string[] };
      if (!r.ok) {
        setMsg({ kind: "err", text: t.saveFailed(j.error ?? r.statusText) });
        return;
      }
      setForm({ authToken: "", apiKey: "", baseUrl: "", model: "", fastModel: "", libraryPath: "" });
      await load();
      setMsg({ kind: "ok", text: t.apiSaved });
    } catch (e) {
      setMsg({ kind: "err", text: t.saveFailed((e as Error).message) });
    } finally {
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, load, t]);

  const Field = ({
    label,
    field,
    placeholder,
    mono = false,
  }: {
    label: string;
    field: keyof typeof form;
    placeholder: string;
    mono?: boolean;
  }) => (
    <label className="block text-xs text-zinc-500">
      <span className="flex items-center gap-1.5 flex-wrap">
        {label}
        {placeholder && <span className="text-[10px] text-zinc-400 font-mono">{placeholder}</span>}
      </span>
      <input
        value={form[field]}
        onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
        placeholder={t.apiKeepHint}
        spellCheck={false}
        className={
          "mt-1 w-full px-2.5 py-1.5 text-sm rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 outline-none focus:border-blue-500 " +
          (mono ? "font-mono text-xs" : "")
        }
      />
    </label>
  );

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
      <header className="flex items-start gap-2">
        <KeyRound className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold">{t.apiTitle}</h2>
          <p className="text-xs text-zinc-500 mt-0.5 leading-5">{t.apiDesc}</p>
        </div>
      </header>

      {cfg === null ? (
        <div className="text-xs text-zinc-500 flex items-center gap-2 py-3 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> {t.loading}
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field
              label={t.apiAuthToken}
              field="authToken"
              placeholder={cfg.masked["PROJECT_ANTHROPIC_AUTH_TOKEN"] ?? (cfg.hasAuthToken ? "••••" : t.apiNotSet)}
              mono
            />
            <Field
              label={t.apiApiKey}
              field="apiKey"
              placeholder={cfg.masked["PROJECT_ANTHROPIC_API_KEY"] ?? (cfg.hasApiKey ? "••••" : t.apiNotSet)}
              mono
            />
            <Field
              label={t.apiBaseUrl}
              field="baseUrl"
              placeholder={cfg.baseUrl ?? t.apiNotSet}
              mono
            />
            <Field
              label={t.apiModel}
              field="model"
              placeholder={cfg.model ?? t.apiNotSet}
              mono
            />
            <Field
              label={t.apiFastModel}
              field="fastModel"
              placeholder={cfg.fastModel ?? t.apiNotSet}
              mono
            />
            <Field
              label={t.libPathLabel}
              field="libraryPath"
              placeholder={cfg.libraryPath}
              mono
            />
          </div>
          <div className="text-[10px] text-zinc-400 font-mono truncate" title={cfg.envFile ?? cfg.dataDir}>
            {t.apiKeepHint} · {cfg.envFile ? `.env.local → ${cfg.envFile}` : ".env.local"} ·{" "}
            {t.dataDirLabel}: {cfg.dataDir}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => void save()}
              disabled={saving}
              className="px-3 py-1.5 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {t.common.save}
            </button>
            {msg && (
              <span className={"text-xs " + (msg.kind === "ok" ? "text-emerald-600" : "text-rose-600")}>
                {msg.text}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
