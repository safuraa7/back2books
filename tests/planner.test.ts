import { test } from "node:test";
import assert from "node:assert/strict";
import { generatePlan, applyCatchUp, stageForDay, DEFAULT_DAILY_MINUTES } from "../lib/planner.ts";
import type { SubjectCode } from "../lib/types.ts";

const profile = { daysRemaining: 60, dailyMinutes: 120, subjects: ["maths", "english"] as SubjectCode[], difficultSubjects: [] as SubjectCode[], levels: {}, studiedChapters: [] as string[] };

test("60 days, 4 stages", () => { const p = generatePlan({ profile, chapters: [] }); assert.equal(p.days.length, 60); assert.equal(p.days[0].stage, 1); assert.equal(p.days[7].stage, 2); assert.equal(p.days[30].stage, 3); assert.equal(p.days[59].stage, 4); });
test("stage boundaries", () => { assert.equal(stageForDay(1), 1); assert.equal(stageForDay(7), 1); assert.equal(stageForDay(8), 2); assert.equal(stageForDay(30), 2); assert.equal(stageForDay(31), 3); assert.equal(stageForDay(45), 3); assert.equal(stageForDay(46), 4); assert.equal(stageForDay(60), 4); });
test("daily total never exceeds limit", () => { const p = generatePlan({ profile, chapters: [] }); for (const d of p.days) assert.ok(d.totalMinutes <= p.dailyMinutes, `day ${d.day} total ${d.totalMinutes}`); });
test("default 120 min structure sums to 120", () => { const p = generatePlan({ profile, chapters: [] }); assert.equal(p.structure.reduce((a, b) => a + b.minutes, 0), 120); assert.equal(DEFAULT_DAILY_MINUTES, 120); });
test("catch-up does not exceed daily limit", () => { const p = generatePlan({ profile, chapters: [] }); const next = applyCatchUp(p, [3, 5, 8]); for (const d of next.days) assert.ok(d.totalMinutes <= p.dailyMinutes, `day ${d.day} total ${d.totalMinutes}`); assert.equal(next.days.find((d) => d.day === 3)?.status, "missed"); });
test("disclaimers present, no promises", () => { const p = generatePlan({ profile, chapters: [] }); assert.ok(p.disclaimers.some((d) => /not a promise/i.test(d))); });
test("respects custom daily minutes", () => { const p = generatePlan({ profile: { ...profile, dailyMinutes: 90 }, chapters: [] }); assert.equal(p.dailyMinutes, 90); for (const d of p.days) assert.ok(d.totalMinutes <= 90); });
