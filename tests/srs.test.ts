import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewCard, dueCards, isDue, scheduleMistakeReview } from "../lib/srs.ts";
import type { Flashcard, Mistake } from "../lib/types.ts";

const base: Flashcard = { id: "c", kind: "qa", front: "f", back: "b", ease: 2.5, interval: 0, repetitions: 0, dueAt: "2020-01-01" };

test("forgotten card returns soon", () => { const r = reviewCard(base, "again", new Date(2024, 0, 1, 12)); assert.equal(r.repetitions, 0); assert.equal(r.interval, 1); assert.equal(r.dueAt, "2024-01-02"); });
test("good increases interval", () => { let c = reviewCard(base, "good", new Date(2024, 0, 1, 12)); assert.equal(c.repetitions, 1); c = reviewCard(c, "good", new Date(2024, 0, 2, 12)); assert.ok(c.interval >= 3); });
test("isDue", () => { assert.equal(isDue({ ...base, dueAt: "2020-01-01" }), true); assert.equal(isDue({ ...base, dueAt: "2999-01-01" }), false); });
test("dueCards sorted", () => { const out = dueCards([{ ...base, id: "a", dueAt: "2021-01-02" }, { ...base, id: "b", dueAt: "2021-01-01" }], new Date("2024-01-01")); assert.equal(out[0].id, "b"); });
test("scheduleMistakeReview", () => { const m: Mistake = { id: "m", question: "q", yourAnswer: "", correctAnswer: "a", explanation: "", concept: "", scheduledReviewAt: "2024-01-01", timesSeen: 1, timesCorrected: 0, createdAt: "2024-01-01", lastSeenAt: "2024-01-01" }; const r = scheduleMistakeReview(m, false, new Date(2024, 0, 1, 12)); assert.equal(r.timesSeen, 2); assert.equal(r.scheduledReviewAt, "2024-01-02"); });
