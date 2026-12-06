import { test } from "node:test";
import assert from "node:assert/strict";
import { buildResult, gradeQuestion } from "../lib/grade.ts";
import { gradeAnswer, AI_ESTIMATE_DISCLAIMER } from "../lib/ai/answer-grade.ts";
import type { Question } from "../lib/types.ts";

const q = (p: Partial<Question> & { id: string }): Question => ({ subjectId: "maths", text: "t", type: "mcq", marks: 1, answer: "a", explanation: "", difficulty: "easy", source: "starter", ...p });

test("mcq correct", () => { assert.equal(gradeQuestion(q({ id: "1", type: "mcq", correctIndex: 2, options: ["a", "b", "c"] }), { questionId: "1", chosenIndex: 2 }).correct, true); });
test("mcq incorrect", () => { assert.equal(gradeQuestion(q({ id: "1", type: "mcq", correctIndex: 2 }), { questionId: "1", chosenIndex: 0 }).correct, false); });
test("unanswered not correct", () => { assert.equal(gradeQuestion(q({ id: "1" }), { questionId: "1" }).correct, false); });
test("buildResult totals + topic performance + weak areas", () => { const questions = [q({ id: "1", type: "mcq", correctIndex: 0, marks: 1, topic: "t1" }), q({ id: "2", type: "mcq", correctIndex: 1, marks: 1, topic: "t2" })]; const res = buildResult({ id: "r", kind: "daily", title: "x", questions, answers: [{ questionId: "1", chosenIndex: 0 }, { questionId: "2", chosenIndex: 0 }] }); assert.equal(res.totalMarks, 2); assert.equal(res.obtainedMarks, 1); assert.equal(res.correct, 1); assert.equal(res.incorrect, 1); assert.ok(res.weakAreas.includes("t2")); });
test("answer grade disclaimer + no fabrication", () => { const f = gradeAnswer({ question: "State Ohm's law", studentAnswer: "V = IR", marks: 1, expectedKeywords: ["V = IR", "ohm"] }); assert.ok(f.disclaimer === AI_ESTIMATE_DISCLAIMER); assert.ok(f.keywordsPresent.length >= 1); assert.ok(f.estimatedMarksRange![0] <= f.estimatedMarksRange![1]); });
test("empty answer scores zero", () => { const f = gradeAnswer({ question: "q", studentAnswer: "", marks: 2 }); assert.equal(f.accuracy, 0); assert.equal(f.estimatedMarksRange![0], 0); });
