"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronsDown, Languages, Menu, Moon, Settings, Sun, User, X } from "lucide-react";
import { LanguageProvider, useLang } from "@/lib/i18n/context";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { UserTypography } from "@/components/style/UserTypography";

const NAV_LINKS = [
  { href: "/", key: "dashboard" },
  { href: "/quiz", key: "quiz" },
  { href: "/interview", key: "interview" },
  { href: "/library", key: "library" },
  { href: "/bank", key: "bank" },
  { href: "/resume", key: "resume" },
  { href: "/feedback", key: "feedback" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <Shell>{children}</Shell>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  // 顶栏默认收起，鼠标悬浮展开（移动端无 hover：保持展开）
  const [navOpen, setNavOpen] = useState(false);
  const [mdUp, setMdUp] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => setMdUp(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // 桌面端收起高度同步给固定布局页（h-[calc(100dvh-var(--nav-h))]）
  useEffect(() => {
    const h = navOpen || !mdUp ? "3.5rem" : "2rem";
    document.documentElement.style.setProperty("--nav-h", h);
  }, [navOpen, mdUp]);

  const collapsed = !navOpen;
  // 收起态：导航/右侧控件淡出（仅桌面；移动端常显）
  const fadeCls = collapsed
    ? "md:opacity-0 md:pointer-events-none"
    : "opacity-100";

  return (
    <>
      {/* 用户排版 CSS（typography.css）全局注入：全站 markdown 渲染实时生效 */}
      <UserTypography />
      <header
        onMouseEnter={() => setNavOpen(true)}
        onMouseLeave={() => {
          if (!avatarOpen) setNavOpen(false);
        }}
        className={
          "border-b border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#292a2d] sticky top-0 z-10 shadow-sm transition-[height] duration-200 " +
          (collapsed ? "h-14 md:h-8" : "h-14")
        }
      >
        <div className="px-3 sm:px-6 h-full flex items-center gap-2 sm:gap-6">
          {/* 移动端：汉堡菜单 */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
            className="md:hidden p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link href="/" className="font-semibold tracking-tight shrink-0 text-sm sm:text-base">
            <span style={{ color: "#1a73e8" }}>AI Infra</span>
            <span className="text-zinc-400 mx-1">·</span>
            <span className="hidden sm:inline">{t.nav.brandSub}</span>
          </Link>
          {/* 收起态提示（桌面） */}
          {collapsed && (
            <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-1 text-[10px] text-zinc-400 pointer-events-none select-none">
              <ChevronsDown className="w-3 h-3" />
              <span>{t.nav.hoverExpand}</span>
            </div>
          )}
          {/* 桌面端导航 */}
          <nav
            className={
              "hidden md:flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-300 flex-1 transition-opacity duration-150 " +
              fadeCls
            }
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="hover:text-zinc-900 dark:hover:text-white whitespace-nowrap"
              >
                {t.nav[l.key]}
              </Link>
            ))}
          </nav>
          <div
            className={
              "flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0 transition-opacity duration-150 " +
              fadeCls
            }
          >
            <button
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}
              title="切换语言 / Switch language"
              className="flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Languages className="w-3.5 h-3.5" />
              <span className="font-semibold">{lang === "zh" ? "中" : "EN"}</span>
              <span className="text-zinc-400">/</span>
              <span className="text-zinc-400">{lang === "zh" ? "EN" : "中"}</span>
            </button>
            <ThemeToggle />
            {/* 头像 → 下拉菜单（设置入口） */}
            <div className="relative shrink-0">
              <button
                onClick={() => setAvatarOpen((v) => !v)}
                title={t.nav.settings}
                className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white flex items-center justify-center shadow-sm hover:opacity-90"
              >
                <User className="w-4 h-4" />
              </button>
              {avatarOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setAvatarOpen(false)} />
                  <div className="absolute right-0 top-10 z-30 w-44 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-xl py-1">
                    <div className="px-3 py-2 text-[10px] text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                      AI Infra Tutor · {t.nav.avatarHint}
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <Settings className="w-4 h-4 text-zinc-500" />
                      {t.nav.settings}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {/* 移动端下拉菜单 */}
        {menuOpen && (
          <nav className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#292a2d] grid grid-cols-2 gap-1 p-2">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2.5 text-sm rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                {t.nav[l.key]}
              </Link>
            ))}
            <Link
              href="/settings"
              onClick={() => setMenuOpen(false)}
              className="col-span-2 px-3 py-2.5 text-sm rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
            >
              <Settings className="w-4 h-4 text-zinc-500" /> {t.nav.settings}
            </Link>
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      onClick={toggle}
      title={dark ? "切换为浅色模式" : "切换为深色模式"}
      className="p-1.5 text-xs rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center"
    >
      {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
    </button>
  );
}
