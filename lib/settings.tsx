"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang } from "./types";
import { dirFor, t } from "./i18n";

export interface Settings {
  interfaceLang: Lang;
  teachingLang: Lang;
  studyLang: Lang;
  dailyMinutes: number;
  largeText: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
  dyslexiaFont: boolean;
  /** exam countdown */
  examDate?: string;
}

const DEFAULT_SETTINGS: Settings = {
  interfaceLang: "en", teachingLang: "en", studyLang: "en", dailyMinutes: 120,
  largeText: false, highContrast: false, reduceMotion: false, dyslexiaFont: false,
};

const KEY = "ssc-settings-v1";

interface Ctx {
  settings: Settings;
  set: (patch: Partial<Settings>) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const SettingsCtx = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); setSettings({ ...DEFAULT_SETTINGS, ...s }); } catch { /* */ }
  }, []);

  const set = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => { const next = { ...prev, ...patch }; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* */ } return next; });
  }, []);

  // apply document language/dir + accessibility classes
  useEffect(() => {
    if (typeof document === "undefined") return;
    const el = document.documentElement;
    el.lang = settings.interfaceLang;
    el.dir = dirFor(settings.interfaceLang);
    el.classList.toggle("large-text", settings.largeText);
    el.classList.toggle("high-contrast", settings.highContrast);
    el.classList.toggle("reduce-motion", settings.reduceMotion);
    el.classList.toggle("dyslexia-font", settings.dyslexiaFont);
  }, [settings]);

  const value = useMemo<Ctx>(() => ({
    settings, set,
    t: (key: string) => t(key, settings.interfaceLang),
    dir: dirFor(settings.interfaceLang),
  }), [settings, set]);

  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsCtx);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
