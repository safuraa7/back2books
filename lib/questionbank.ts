// Question bank. Starter questions from seed content + admin-added + extracted
// from uploaded previous papers. Official vs AI-generated is always marked.

import { seedFoundationMaths } from "./content";
import type { Question, SubjectCode, QuestionType } from "./types";

export function starterBank(): Question[] {
  const qs: Question[] = [];
  for (const ch of seedFoundationMaths()) for (const t of ch.topics) for (const l of t.lessons) {
    for (const q of [...l.easyPractice, ...l.boardQuestions, ...l.previousYearQuestions, ...l.shortTest]) {
      qs.push({ ...q, chapterId: ch.id, subjectId: "maths" });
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

export interface BankFilter { subjectId?: SubjectCode; chapterId?: string; type?: QuestionType; limit?: number; }

export function pickQuestions(bank: Question[], filter: BankFilter): Question[] {
  let qs = bank;
  if (filter.subjectId) qs = qs.filter((q) => q.subjectId === filter.subjectId);
  if (filter.chapterId) qs = qs.filter((q) => q.chapterId === filter.chapterId);
  if (filter.type) qs = qs.filter((q) => q.type === filter.type);
  // shuffle for active recall variety
  qs = [...qs].sort(() => Math.random() - 0.5);
  return filter.limit ? qs.slice(0, filter.limit) : qs;
}
