// Assessment scoring. Produces AssessmentResult + topic performance + weak areas.

import type { AssessmentResult, Question, QuestionType } from "./types";

export interface AnswerInput { questionId: string; yourAnswer?: string; chosenIndex?: number; }

const SELF_GRADED: QuestionType[] = ["short", "long", "numerical", "diagram-label", "letter", "essay", "difference", "definition", "timeline"];

// auto-grade objective types; short/long are compared leniently + flagged for self-check
export function gradeQuestion(q: Question, ans: AnswerInput): { correct: boolean; autoGraded: boolean } {
  if (ans.yourAnswer === undefined && ans.chosenIndex === undefined) return { correct: false, autoGraded: true };
  if (q.type === "mcq") return { correct: ans.chosenIndex === q.correctIndex, autoGraded: true };
  if (q.type === "true-false") {
    const yes = (ans.yourAnswer ?? "").trim().toLowerCase();
    const correct = norm(q.answer) === "true" ? yes === "true" : yes === "false";
    return { correct, autoGraded: true };
  }
  if (q.type === "fill-blank") return { correct: norm(ans.yourAnswer ?? "") === norm(q.answer) || norm(q.answer).includes(norm(ans.yourAnswer ?? "")) && !!norm(ans.yourAnswer ?? ""), autoGraded: true };
  // match: "left=right" pairs simple contains check
  if (q.type === "match") return { correct: norm(ans.yourAnswer ?? "").length > 0 && overlapEnough(ans.yourAnswer ?? "", q.answer), autoGraded: false };
  // self-graded / short: keyword overlap estimate, flagged
  if (SELF_GRADED.includes(q.type)) return { correct: overlapEnough(ans.yourAnswer ?? "", q.answer), autoGraded: false };
  return { correct: norm(ans.yourAnswer ?? "") === norm(q.answer), autoGraded: true };
}

function norm(s: string): string { return s.toLowerCase().replace(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F\u0600-\u06FF ]/g, "").replace(/\s+/g, " ").trim(); }
function overlapEnough(a: string, b: string): boolean {
  const A = new Set(norm(a).split(" ").filter((w) => w.length > 2)); const B = new Set(norm(b).split(" ").filter((w) => w.length > 2));
  if (!A.size || !B.size) return norm(a).length > 0 && norm(b).includes(norm(a));
  let inter = 0; for (const x of A) if (B.has(x)) inter++;
  return inter / B.size >= 0.4 || inter / A.size >= 0.5;
}

export function buildResult(opts: {
  id: string; kind: AssessmentResult["kind"]; title: string; questions: Question[]; answers: AnswerInput[];
  subjectId?: AssessmentResult["subjectId"]; chapterId?: string; topic?: string; durationMinutes?: number; timed?: boolean;
}): AssessmentResult {
  const perQuestion: AssessmentResult["perQuestion"] = [];
  const topicPerformance: Record<string, { correct: number; total: number }> = {};
  let obtained = 0; let correct = 0; let incorrect = 0; let unanswered = 0; let totalMarks = 0;

  for (const q of opts.questions) {
    const ans = opts.answers.find((a) => a.questionId === q.id);
    const answered = !!ans && (ans.yourAnswer !== undefined || ans.chosenIndex !== undefined) && (ans.yourAnswer?.trim() !== "" || ans.chosenIndex !== undefined);
    const { correct: isCorrect } = gradeQuestion(q, ans ?? { questionId: q.id });
    const obtainedMarks = isCorrect ? q.marks : 0;
    totalMarks += q.marks; obtained += obtainedMarks;
    if (!answered) unanswered++; else if (isCorrect) correct++; else incorrect++;

    const topic = q.topic ?? "General";
    topicPerformance[topic] = topicPerformance[topic] ?? { correct: 0, total: 0 };
    topicPerformance[topic].total++; if (isCorrect) topicPerformance[topic].correct++;

    perQuestion.push({
      questionId: q.id, yourAnswer: ans?.yourAnswer ?? (ans?.chosenIndex !== undefined ? q.options?.[ans.chosenIndex] : undefined),
      correctAnswer: q.answer, correct: isCorrect, unanswered: !answered, marks: q.marks, obtained: obtainedMarks,
      topic, explanation: q.explanation,
    });
  }

  const weakAreas = Object.entries(topicPerformance).filter(([, v]) => v.correct / v.total < 0.6).map(([k]) => k);
  const recommendedRevision = weakAreas.slice(0, 6).map((w) => `Revise: ${w}`);
  return {
    id: opts.id, kind: opts.kind, subjectId: opts.subjectId, chapterId: opts.chapterId, topic: opts.topic, title: opts.title,
    takenAt: new Date().toISOString(), durationMinutes: opts.durationMinutes, timed: opts.timed,
    totalMarks, obtainedMarks: obtained, correct, incorrect, unanswered, perQuestion, topicPerformance, weakAreas, recommendedRevision,
  };
}

