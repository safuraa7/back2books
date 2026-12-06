"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";
import type { Lang } from "@/lib/types";
import { LANG_NAMES } from "@/lib/i18n";

const NAV = [
  { href: "/", key: "home" },
  { href: "/my-60-day", key: "myPlan" },
  { href: "/learn", key: "learn" },
  { href: "/foundation-school", key: "foundationSchool" },
  { href: "/subjects", key: "allSubjects" },
  { href: "/teacher", key: "aiTeacher" },
  { href: "/camera", key: "cameraUpload" },
  { href: "/previous-papers", key: "previousPapers" },
  { href: "/tests", key: "testsQuizzes" },
  { href: "/answer-trainer", key: "answerTrainer" },
  { href: "/revision", key: "revisionCentre" },
  { href: "/progress", key: "myProgress" },
  { href: "/games", key: "games" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { settings, set, t } = useSettings();
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-bold text-brand-700">
            <span aria-hidden className="text-2xl">📚</span>
            <span className="hidden sm:inline">{t("appName")}</span>
          </Link>
          <div className="flex-1" />
          <LanguagePicker />
          <Link href="/settings" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">{t("settings")}</Link>
          <Link href="/admin" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">{t("admin")}</Link>
          <details className="md:hidden">
            <summary className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium">☰ {t("learn")}</summary>
            <nav className="absolute right-2 mt-2 max-h-[70vh] overflow-auto rounded-xl border bg-white p-2 shadow-lg" aria-label="Mobile navigation">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100">{t(n.key)}</Link>)}
            </nav>
          </details>
        </div>
        <nav className="mx-auto hidden max-w-7xl gap-1 overflow-x-auto px-4 pb-2 md:flex" aria-label="Main navigation">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${pathname === n.href ? "bg-brand-100 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>
              {t(n.key)}
            </Link>
          ))}
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-slate-500">
          <p className="font-medium text-slate-700">{t("appName")}</p>
          <p>{t("tagline")}</p>
          <p className="mt-1">{t("freeForStudents")} {t("privacyNote")}</p>
          <p className="mt-1">{t("officialSourceNote")}</p>
          <p className="mt-1">{t("aiEstimateDisclaimer")}</p>
        </div>
      </footer>
    </>
  );
}

function LanguagePicker() {
  const { settings, set, t } = useSettings();
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="sr-only">{t("interfaceLanguage")}</span>
      <select aria-label={t("interfaceLanguage")} value={settings.interfaceLang}
        onChange={(e) => set({ interfaceLang: e.target.value as Lang })}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
        {(Object.keys(LANG_NAMES) as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAMES[l].native}</option>)}
      </select>
    </label>
  );
}
