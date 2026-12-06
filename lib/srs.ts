// Spaced repetition (SM-2 variant). Performance-based revision intervals.
// Tracks retention measured days after learning, not just immediate recall.

import type { Flashcard, Mistake } from "./types";

export type Grade = "again" | "hard" | "good" | "easy";

const GRADE_Q: Record<Grade, number> = { again: 0, hard: 3, good: 4, easy: 5 };

export function reviewCard(card: Flashcard, grade: Grade, now = new Date()): Flashcard {
  const q = GRADE_Q[grade];
  let { ease, interval, repetitions } = card;
  ease = ease ?? 2.5;
  interval = interval ?? 0;
  repetitions = repetitions ?? 0;

  if (q < 3) {
    // forgot: restart, schedule soon (a few days later retention is checked)
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 3;
    else interval = Math.round(interval * ease);
    repetitions += 1;
    // adjust ease, clamp to [1.3, 3.0]
    ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    ease = Math.max(1.3, Math.min(3.0, ease));
    if (grade === "hard") interval = Math.max(1, Math.round(interval * 0.8));
    if (grade === "easy") interval = Math.round(interval * 1.3);
  }

  const due = new Date(now);
  due.setDate(due.getDate() + interval);
  return {
    ...card,
    ease,
    interval,
    repetitions,
    dueAt: due.toISOString().slice(0, 10),
    lastReviewedAt: now.toISOString().slice(0, 10),
  };
}

export function isDue(card: Flashcard, today = new Date()): boolean {
  return new Date(card.dueAt).getTime() <= startOfDay(today).getTime();
}

export function dueCards(cards: Flashcard[], today = new Date()): Flashcard[] {
  return cards.filter((c) => isDue(c, today)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

function startOfDay(d: Date): Date { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

// retention measured after a few days vs immediate recall
export function retentionEstimate(card: Flashcard): { immediate: number; afterDays: number | null; retained: boolean | null } {
  const immediate = card.repetitions > 0 ? Math.min(100, 50 + card.repetitions * 10) : 0;
  const afterDays = card.retainedAfterDays ?? null;
  return { immediate, afterDays, retained: afterDays === null ? null : afterDays >= card.interval };
}

// ---- Mistake notebook ----
export function mistakeToCard(m: Mistake): Flashcard {
  return {
    id: "mistake-" + m.id,
    kind: "qa",
    subjectId: m.subjectId,
    chapterId: m.chapterId,
    front: m.question,
    back: `${m.correctAnswer}\n\n${m.explanation}`,
    ease: 2.5, interval: 1, repetitions: 0,
    dueAt: m.scheduledReviewAt,
    source: { kind: "ai-generated", note: "From your mistake notebook" },
  };
}

export function scheduleMistakeReview(m: Mistake, gotItRight: boolean, now = new Date()): Mistake {
  const days = gotItRight ? Math.min(30, 1 + m.timesCorrected * 3) : 1;
  const due = new Date(now); due.setDate(due.getDate() + days);
  return {
    ...m,
    scheduledReviewAt: due.toISOString().slice(0, 10),
    timesSeen: m.timesSeen + 1,
    timesCorrected: m.timesCorrected + (gotItRight ? 1 : 0),
    lastSeenAt: now.toISOString().slice(0, 10),
  };
}
