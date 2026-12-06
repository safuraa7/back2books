// Board answer-writing feedback. Heuristic + provider hook. Clearly an
// educational estimate, NOT an official examiner's evaluation. Official
// marking schemes, when available, are shown separately.

import type { AnswerFeedback } from "../types";

export const AI_ESTIMATE_DISCLAIMER =
  "AI feedback is an educational estimate, not an official examiner's evaluation. " +
  "Official answers and marking schemes, when available, are shown separately. " +
  "Use official marking schemes for final self-assessment.";

export interface GradeInput {
  question: string;
  studentAnswer: string;
  marks: number;
  /** official / expected keywords & points if known */
  expectedKeywords?: string[];
  /** official model answer if known */
  officialAnswer?: string;
  /** official marking scheme if known */
  markingScheme?: string;
  /** answer structure expectations */
  expectsDiagram?: boolean;
}

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "is", "it", "for", "on", "with", "as", "at", "by", "from", "this", "that", "are", "be"]);

function tokens(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F\u0600-\u06FF ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

export function gradeAnswer(input: GradeInput): AnswerFeedback {
  const ans = input.studentAnswer.trim();
  const marks = input.marks;
  if (!ans) {
    return {
      accuracy: 0, completeness: 0, keywordsPresent: [], keywordsMissing: input.expectedKeywords ?? [],
      structureScore: 0, grammarScore: 0, missingPoints: ["No answer written."], suggestions: ["Write at least a short answer. For board exams, include key points."],
      estimatedMarksRange: [0, marks], disclaimer: AI_ESTIMATE_DISCLAIMER, officialMarks: undefined,
    };
  }

  const ansTokens = new Set(tokens(ans));
  const ansLower = ans.toLowerCase();

  // keywords
  const expected = new Set<string>([
    ...(input.expectedKeywords ?? []),
    ...(input.officialAnswer ? tokens(input.officialAnswer) : []),
  ].map((k) => k.toLowerCase()));
  const keywordsPresent: string[] = [];
  const keywordsMissing: string[] = [];
  for (const k of expected) {
    if (k.length <= 2) continue;
    if (ansLower.includes(k) || [...ansTokens].some((t) => t.includes(k) || k.includes(t))) keywordsPresent.push(k);
    else keywordsMissing.push(k);
  }

  const kwCoverage = expected.size ? keywordsPresent.length / expected.size : 0.5;

  // structure
  const hasIntro = ans.length > 20;
  const hasSteps = /\n|step|\d\.|therefore|hence|thus|first|second|finally/i.test(ans);
  const lengthScore = Math.min(1, ans.length / (marks >= 4 ? 300 : marks >= 2 ? 120 : 40));
  const structureScore = Math.round(((hasIntro ? 0.4 : 0.1) + (hasSteps ? 0.3 : 0.1) + lengthScore * 0.3) * 100);
  const grammarScore = grammarEstimate(ans);

  const completeness = Math.round(Math.min(100, kwCoverage * 70 + lengthScore * 30));
  const accuracy = Math.round(Math.min(100, kwCoverage * 80 + (input.officialAnswer && ansLower.length > 0 ? overlap(ans, input.officialAnswer) * 20 : kwCoverage * 20)));

  const missingPoints = keywordsMissing.slice(0, 8).map((k) => `Possibly missing keyword/point: "${k}"`);
  if (marks >= 4 && !/diagram|figure|label|draw/i.test(ans) && input.expectsDiagram) missingPoints.push("Consider adding a labelled diagram (marks often given).");
  if (marks >= 2 && ans.length < 60) missingPoints.push("Answer may be too short for the marks; add key points.");

  const suggestions: string[] = [];
  if (keywordsMissing.length) suggestions.push("Include missing keywords: " + keywordsMissing.slice(0, 5).join(", ") + ".");
  if (!hasSteps && marks >= 2) suggestions.push("Use clear steps / points; show working for numericals.");
  if (marks >= 4) suggestions.push("Start with a one-line introduction, give points, conclude. Add diagram if relevant.");
  if (grammarScore < 60) suggestions.push("Improve sentence structure; keep sentences short and clear.");

  const overall = (accuracy + completeness + structureScore + grammarScore) / 4;
  const lo = Math.max(0, Math.round((overall / 100) * marks - 0.5));
  const hi = Math.min(marks, Math.round((overall / 100) * marks + 0.5));

  return {
    accuracy, completeness, keywordsPresent, keywordsMissing,
    structureScore, grammarScore, missingPoints, suggestions,
    estimatedMarksRange: [lo, hi], disclaimer: AI_ESTIMATE_DISCLAIMER,
    officialMarks: marks,
  };
}

function overlap(a: string, b: string): number {
  const A = new Set(tokens(a)); const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const x of A) if (B.has(x)) inter++;
  return inter / Math.min(A.size, B.size);
}

function grammarEstimate(s: string): number {
  let score = 70;
  const sentences = s.split(/[.!?]+/).filter((x) => x.trim().length > 0);
  if (sentences.length === 0) score -= 20;
  // very long run-on sentences
  const longest = sentences.reduce((m, x) => Math.max(m, x.split(/\s+/).length), 0);
  if (longest > 40) score -= 10;
  // repeated words
  const words = s.toLowerCase().split(/\s+/);
  const dup = words.length - new Set(words).size;
  if (dup > words.length * 0.3) score -= 10;
  return Math.max(0, Math.min(100, score));
}
