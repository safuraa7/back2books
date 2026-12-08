// Client-side progress & success measurement. Guests persist in localStorage;
// account users can sync via API. Measures real learning, not just time spent.
// Safe in browser only.

import type { AssessmentResult, DiagnosticResult, Flashcard, Mistake, StudentProfile, StudyPlan, SubjectCode } from "./types";
import { reviewCard, scheduleMistakeReview, mistakeToCard, dayKey, type Grade } from "./srs";

const KEY = "ssc-progress-v1";

export interface ProgressState {
  profile?: StudentProfile;
  plan?: StudyPlan;
  mistakes: Mistake[];
  cards: Flashcard[];
  results: AssessmentResult[];
  diagnostics: DiagnosticResult[];
  completedChapters: string[];
  /** events for success measurement */
  events: { event: string; subjectId?: string; chapterId?: string; topic?: string; value?: number; at: string }[];
  streak: { current: number; longest: number; lastDay?: string };
  consentGiven: boolean;
}

const DEFAULT: ProgressState = { mistakes: [], cards: [], results: [], diagnostics: [], completedChapters: [], events: [], streak: { current: 0, longest: 0 }, consentGiven: false };

/** Deterministic empty state. Safe during SSR, where localStorage is absent. */
export function emptyProgress(): ProgressState {
  return { mistakes: [], cards: [], results: [], diagnostics: [], completedChapters: [], events: [], streak: { current: 0, longest: 0 }, consentGiven: false };
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return DEFAULT;
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...DEFAULT }; }
}
export function saveProgress(s: ProgressState) { if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(s)); }

export function updateProgress(fn: (s: ProgressState) => ProgressState): ProgressState {
  const next = fn(loadProgress()); saveProgress(next); return next;
}

// ---- events ----
export function track(event: string, data?: { subjectId?: SubjectCode; chapterId?: string; topic?: string; value?: number }) {
  return updateProgress((s) => ({ ...s, events: [...s.events, { event, ...data, at: new Date().toISOString() }].slice(-2000) }));
}

// ---- streak (study day) ----
export function markStudyDay(today = dayKey()) {
  return updateProgress((s) => {
    const last = s.streak.lastDay;
    if (last === today) return s;
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    const current = last === yesterday ? s.streak.current + 1 : 1;
    return { ...s, streak: { current, longest: Math.max(s.streak.longest, current), lastDay: today } };
  });
}

// ---- mistake notebook ----
export function addMistake(m: Omit<Mistake, "id" | "scheduledReviewAt" | "timesSeen" | "timesCorrected" | "createdAt" | "lastSeenAt">) {
  return updateProgress((s) => {
    const now = dayKey();
    const due = new Date(); due.setDate(due.getDate() + 1);
    const mistake: Mistake = { ...m, id: "m-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), scheduledReviewAt: dayKey(due), timesSeen: 1, timesCorrected: 0, createdAt: now, lastSeenAt: now };
    // auto-add to revision cards
    const card = mistakeToCard(mistake);
    return { ...s, mistakes: [mistake, ...s.mistakes].slice(0, 1000), cards: [card, ...s.cards.filter((c) => c.id !== card.id)], events: [...s.events, { event: "mistake", subjectId: m.subjectId, chapterId: m.chapterId, topic: m.topic, at: new Date().toISOString() }] };
  });
}

export function reviewMistake(id: string, gotItRight: boolean) {
  return updateProgress((s) => {
    const mistakes = s.mistakes.map((m) => m.id === id ? scheduleMistakeReview(m, gotItRight) : m);
    // Keep the automatically-created flashcard in sync with the mistake review.
    const cards = s.cards.map((c) => c.id === "mistake-" + id ? reviewCard(c, gotItRight ? "good" : "again") : c);
    return { ...s, mistakes, cards };
  });
}

// ---- flashcards ----
export function addCard(card: Flashcard) { return updateProgress((s) => ({ ...s, cards: [card, ...s.cards.filter((c) => c.id !== card.id)] })); }
export function reviewCardById(id: string, grade: Grade) {
  return updateProgress((s) => ({ ...s, cards: s.cards.map((c) => c.id === id ? reviewCard(c, grade) : c) }));
}

// ---- results ----
export function addResult(r: AssessmentResult) {
  return updateProgress((s) => {
    const events = [...s.events, { event: r.kind, subjectId: r.subjectId, chapterId: r.chapterId, value: r.totalMarks ? (r.obtainedMarks / r.totalMarks) * 100 : 0, at: r.takenAt }];
    return { ...s, results: [r, ...s.results].slice(0, 500), events };
  });
}

export function markChapterComplete(chapterId: string) { return updateProgress((s) => ({ ...s, completedChapters: Array.from(new Set([...s.completedChapters, chapterId])) })); }

// ---- optional server sync for signed-in accounts ----
export async function pushProgress(): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ progress: loadProgress() }) });
    if (res.ok) return { ok: true, message: "Progress synced to your account." };
    const d = await res.json().catch(() => ({}));
    return { ok: false, message: d.error ?? "Guest mode: progress stays in this browser." };
  } catch { return { ok: false, message: "Sync unavailable; progress stays in this browser." }; }
}
export async function pullProgress(): Promise<boolean> {
  try {
    const res = await fetch("/api/progress"); const d = await res.json();
    if (d.progress) { saveProgress({ ...loadProgress(), ...d.progress }); return true; } return false;
  } catch { return false; }
}

// ---- success measurement (Section 24) ----
export interface SuccessMetrics {
  initialDiagnostic?: number;
  latestDiagnostic?: number;
  foundationImprovement: number | null;
  topicMasteryAvg: number | null;
  quizImprovement: number | null;
  retentionAfterRevision: number | null;
  chapterCompletion: number;
  previousPaperPerformance: number | null;
  mockPerformance: number | null;
  repeatedMistakesReduced: boolean | null;
  confidence: number | null;
}

export function computeSuccessMetrics(s: ProgressState, totalChapters = 0): SuccessMetrics {
  const pct = (r: AssessmentResult) => (r.totalMarks ? (r.obtainedMarks / r.totalMarks) * 100 : 0);
  const diagnostics = s.diagnostics;
  const initialDiagnostic = diagnostics.length ? diagnostics[diagnostics.length - 1].score : s.results.filter((r) => r.kind === "diagnostic").length ? pct(s.results.filter((r) => r.kind === "diagnostic").slice(-1)[0]) : undefined;
  const latestDiagnostic = diagnostics.length ? diagnostics[0].score : initialDiagnostic;

  const quizResults = s.results.filter((r) => ["daily", "topic", "chapter", "subject", "weekly"].includes(r.kind));
  const quizImprovement = quizResults.length >= 2 ? pct(quizResults[0]) - pct(quizResults[quizResults.length - 1]) : null;

  const mastery = s.results.filter((r) => r.kind === "topic" || r.kind === "chapter");
  const topicMasteryAvg = mastery.length ? mastery.reduce((a, r) => a + pct(r), 0) / mastery.length : null;

  const mocks = s.results.filter((r) => r.kind === "mock");
  const mockPerformance = mocks.length ? mocks.reduce((a, r) => a + pct(r), 0) / mocks.length : null;
  const pyq = s.results.filter((r) => r.kind === "pyq");
  const previousPaperPerformance = pyq.length ? pyq.reduce((a, r) => a + pct(r), 0) / pyq.length : null;

  const retained = s.cards.filter((c) => c.retainedAfterDays !== undefined);
  const retentionAfterRevision = retained.length ? retained.filter((c) => (c.retainedAfterDays ?? 0) >= c.interval).length / retained.length * 100 : null;

  const corrected = s.mistakes.filter((m) => m.timesCorrected > 0).length;
  const repeatedMistakesReduced = s.mistakes.length ? corrected / s.mistakes.length >= 0.5 : null;

  return {
    initialDiagnostic, latestDiagnostic,
    foundationImprovement: initialDiagnostic !== undefined && latestDiagnostic !== undefined ? latestDiagnostic - initialDiagnostic : null,
    topicMasteryAvg, quizImprovement, retentionAfterRevision,
    chapterCompletion: totalChapters ? s.completedChapters.length / totalChapters * 100 : 0,
    previousPaperPerformance, mockPerformance, repeatedMistakesReduced, confidence: null,
  };
}
