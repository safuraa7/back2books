"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";
import type { Lang } from "@/lib/types";
import { LANG_NAMES } from "@/lib/i18n";

interface NavItem { href: string; label: string; icon: string; }

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Learn",
    items: [
      { href: "/", label: "Dashboard", icon: "🏠" },
      { href: "/my-60-day", label: "My 60-day plan", icon: "🗓️" },
      { href: "/learn", label: "Courses", icon: "📚" },
      { href: "/foundation-school", label: "Foundation School", icon: "🌱" },
      { href: "/teacher", label: "AI Teacher", icon: "🧑‍🏫" },
    ],
  },
  {
    title: "Practise",
    items: [
      { href: "/tests", label: "Tests & quizzes", icon: "✅" },
      { href: "/revision", label: "Memory Lab", icon: "🧠" },
      { href: "/previous-papers", label: "Previous papers", icon: "📄" },
      { href: "/answer-trainer", label: "Answer trainer", icon: "✍️" },
      { href: "/games", label: "Learning games", icon: "🎮" },
      { href: "/camera", label: "Camera & upload", icon: "📷" },
    ],
  },
  {
    title: "You",
    items: [
      { href: "/progress", label: "My progress", icon: "📊" },
      { href: "/settings", label: "Settings", icon: "⚙️" },
      { href: "/admin", label: "Administrator", icon: "🔐" },
    ],
  },
];

const MOBILE = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/learn", label: "Courses", icon: "📚" },
  { href: "/teacher", label: "AI Teacher", icon: "🧑‍🏫" },
  { href: "/tests", label: "Tests", icon: "✅" },
  { href: "/progress", label: "Progress", icon: "📊" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { settings, set, t } = useSettings();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link href="/" className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-lg text-white" aria-hidden>📚</span>
          <span>
            <span className="block text-sm font-bold leading-tight text-slate-900">Back2Books</span>
            <span className="block text-[11px] text-slate-500">Telangana SSC · Class 10</span>
          </span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {GROUPS.map((g) => (
            <div key={g.title} className="mb-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">{g.title}</p>
              <div className="mt-1 space-y-0.5">
                {g.items.map((n) => (
                  <Link key={n.href} href={n.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive(n.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                    <span aria-hidden>{n.icon}</span>{n.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
            <span aria-hidden>🌐</span>
            <span className="sr-only">{t("interfaceLanguage")}</span>
            <select aria-label={t("interfaceLanguage")} value={settings.interfaceLang}
              onChange={(e) => set({ interfaceLang: e.target.value as Lang })}
              className="w-full bg-transparent text-sm outline-none">
              {(Object.keys(LANG_NAMES) as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAMES[l].native}</option>)}
            </select>
          </label>
          <p className="mt-2 px-2 text-[11px] leading-relaxed text-slate-400">Free for students. No registration required to learn.</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white" aria-hidden>📚</span>
            <span className="text-sm">Back2Books</span>
          </Link>
          <div className="flex-1" />
          <select aria-label={t("interfaceLanguage")} value={settings.interfaceLang}
            onChange={(e) => set({ interfaceLang: e.target.value as Lang })}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
            {(Object.keys(LANG_NAMES) as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAMES[l].native}</option>)}
          </select>
          <button onClick={() => setDrawer(true)} className="rounded-lg px-2.5 py-2 text-xl" aria-label="Open menu">☰</button>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 w-80 max-w-[85%] overflow-y-auto bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <p className="font-bold">Menu</p>
              <button onClick={() => setDrawer(false)} className="rounded-lg px-2 py-1 text-lg" aria-label="Close menu">✕</button>
            </div>
            <nav className="mt-3" aria-label="Mobile navigation">
              {GROUPS.map((g) => (
                <div key={g.title} className="mb-4">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{g.title}</p>
                  <div className="mt-1 space-y-0.5">
                    {g.items.map((n) => (
                      <Link key={n.href} href={n.href} onClick={() => setDrawer(false)}
                        className={`flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium ${isActive(n.href) ? "bg-brand-50 text-brand-700" : "text-slate-600"}`}>
                        <span aria-hidden>{n.icon}</span>{n.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-500 sm:px-6">
            <p className="font-medium text-slate-700">Back2Books · Telangana SSC Class 10</p>
            <p className="mt-1">{t("tagline")}</p>
            <p className="mt-1 text-xs">{t("freeForStudents")} {t("privacyNote")}</p>
            <p className="mt-1 text-xs">{t("officialSourceNote")}</p>
            <p className="mt-1 text-xs">{t("aiEstimateDisclaimer")}</p>
          </div>
        </footer>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden" aria-label="Quick navigation">
        <div className="grid grid-cols-5">
          {MOBILE.map((n) => (
            <Link key={n.href} href={n.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive(n.href) ? "text-brand-700" : "text-slate-500"}`}>
              <span className="text-lg" aria-hidden>{n.icon}</span>{n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
