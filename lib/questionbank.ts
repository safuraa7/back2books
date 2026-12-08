// Question bank. Starter questions from seed content + admin-added + extracted
// from uploaded previous papers. Official vs AI-generated is always marked.

import { allChapters } from "./courses";
import type { Question, SubjectCode, QuestionType } from "./types";

export function starterBank(): Question[] {
  const qs: Question[] = [];
  for (const ch of allChapters()) for (const t of ch.topics) for (const l of t.lessons) {
    for (const q of [...l.easyPractice, ...l.boardQuestions, ...l.previousYearQuestions, ...l.shortTest]) {
      qs.push({ ...q, chapterId: ch.id, subjectId: ch.subjectId, topic: q.topic ?? ch.title.en });
    }
  }
  // a few cross-subject starter questions (clearly starter, not official)
  qs.push(
    mk("eng1", "english", "Choose the correct form: She ___ (go/goes) to school every day.", "fill-blank", 1, undefined, "goes", "Third-person singular present adds -s.", "starter"),
    mk("eng2", "english", "Identify the part of speech of 'quickly' in 'She runs quickly'.", "short", 1, undefined, "adverb", "It describes how she runs.", "starter"),
    mk("sci1", "physical-science", "State Ohm's law.", "short", 1, undefined, "V = IR (voltage = current × resistance).", "At constant temperature.", "starter"),
    mk("sci2", "physical-science", "What is the SI unit of force?", "mcq", 1, ["Newton", "Joule", "Watt", "Pascal"], "Newton", "1 N = 1 kg·m/s².", "starter", 0),
    mk("bio1", "biological-science", "What is the basic unit of life?", "mcq", 1, ["cell", "tissue", "organ", "organism"], "cell", "Cells make up all living things.", "starter", 0),
    mk("soc1", "social-studies", "Which document is the supreme law of India?", "mcq", 1, ["Constitution", "Statute", "Judgment", "Charter"], "Constitution", "The Constitution of India.", "starter", 0),
  );
  return qs;
}

function mk(id: string, subjectId: SubjectCode, text: string, type: QuestionType, marks: number, options: string[] | undefined, answer: string, explanation: string, source: Question["source"], correctIndex?: number): Question {
  return { id, subjectId, text, type, marks, options, correctIndex, answer, explanation, difficulty: "easy", source, topic: subjectId };
}

export interface BankFilter { subjectId?: SubjectCode; chapterId?: string; type?: QuestionType; limit?: number; seed?: number; }

/** Deterministic Fisher–Yates shuffle. The same seed always returns the same
 *  order, so server-rendered HTML and the hydrating client agree. */
function seededShuffle<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let state = (Math.floor(seed) + 0x6d2b79f5) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickQuestions(bank: Question[], filter: BankFilter): Question[] {
  let qs = bank;
  if (filter.subjectId) qs = qs.filter((q) => q.subjectId === filter.subjectId);
  if (filter.chapterId) qs = qs.filter((q) => q.chapterId === filter.chapterId);
  if (filter.type) qs = qs.filter((q) => q.type === filter.type);
  // Active-recall variety without breaking hydration: the caller supplies a
  // seed that changes when the student asks for a genuinely new set.
  qs = seededShuffle(qs, filter.seed ?? 0);
  return filter.limit ? qs.slice(0, filter.limit) : qs;
}
