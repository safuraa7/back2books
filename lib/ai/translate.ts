// Multilingual support. Interface language + teaching language + language being
// studied. Natural concept explanations, not word-for-word. Original textbook
// terminology preserved. Real machine translation requires a provider; we keep
// a curated mini-glossary + honest fallback, never silently machine-translate
// official content.

import type { Lang } from "../types";
import { getProvider } from "./provider";

const MINI_GLOSSARY: Record<string, Partial<Record<Lang, string>>> = {
  // English key -> te/hi/ur
  addition: { te: "సంకలనం", hi: "जोड़", ur: "جمع" },
  subtraction: { te: "వ్యవకలనం", hi: "घटाव", ur: "تفریق" },
  multiplication: { te: "గుణకారం", hi: "गुणा", ur: "ضرب" },
  division: { te: "భాగహారం", hi: "भाग", ur: "تقسیم" },
  number: { te: "సంఖ్య", hi: "संख्या", ur: "عدد" },
  fraction: { te: "భిన్నం", hi: "भिन्न", ur: "کسر" },
  decimal: { te: "దశాంశం", hi: "दशमलव", ur: "اعشاریہ" },
  integer: { te: "పూర్ణాంకం", hi: "पूर्णांक", ur: "عدد صحیح" },
  equation: { te: "సమీకరణం", hi: "समीकरण", ur: "مساوات" },
  variable: { te: "చరరాశి", hi: "चर", ur: "متغیر" },
  triangle: { te: "త్రిభుజం", hi: "त्रिभुज", ur: "مثلث" },
  circle: { te: "వృత్తం", hi: "वृत्त", ur: "دائرہ" },
  probability: { te: "సంభావ్యత", hi: "प्रायिकता", ur: "احتمال" },
  meaning: { te: "అర్థం", hi: "अर्थ", ur: "معنی" },
  example: { te: "ఉదాహరణ", hi: "उदाहरण", ur: "مثال" },
  answer: { te: "సమాధానం", hi: "उत्तर", ur: "جواب" },
  question: { te: "ప్రశ్న", hi: "प्रश्न", ur: "سوال" },
  chapter: { te: "అధ్యాయం", hi: "अध्याय", ur: "باب" },
  history: { te: "చరిత్ర", hi: "इतिहास", ur: "تاریخ" },
  geography: { te: "భూగోళశాస్త్రం", hi: "भूगोल", ur: "جغرافیہ" },
  science: { te: "శాస్త్రం", hi: "विज्ञान", ur: "سائنس" },
};

export function glossaryTerm(term: string, lang: Lang): string | undefined {
  return MINI_GLOSSARY[term.toLowerCase()]?.[lang];
}

export interface TranslateResult { text: string; provider: string; machineTranslated: boolean; note?: string; }

export async function translate(text: string, target: Lang, sourceLang: Lang = "en"): Promise<TranslateResult> {
  if (target === sourceLang) return { text, provider: "none", machineTranslated: false };
  const provider = getProvider();
  if (provider.available) {
    const out = await provider.complete([
      { role: "system", content: `Translate the user's text into ${target} (${langName(target)}). Use simple, natural language for a Class 10 student. Preserve original subject terminology and proper nouns. Output ONLY the translation.` },
      { role: "user", content: text },
    ], { temperature: 0.1 });
    if (out.trim()) return { text: out.trim(), provider: provider.name, machineTranslated: true, note: "AI translation; original wording preserved where terminology matters." };
  }
  return { text, provider: "none", machineTranslated: false, note: "A translation provider is not configured; showing the original text. Original terminology preserved." };
}

export function langName(l: Lang): string {
  return l === "en" ? "English" : l === "te" ? "Telugu" : l === "hi" ? "Hindi" : "Urdu";
}
