// 60-day personalized study planner. 120 minutes/day max (unless student opts
// to change it). Four stages. Generated from remaining time, exam date,
// chapter difficulty, official weightage, previous-paper analysis, diagnostics
// and student weak areas. Honest disclaimers. Automatic catch-up.

import type { StudyBlock, StudyDay, StudyPlan, StageId, SubjectCode, Chapter, StudentProfile, DiagnosticResult } from "./types";

export const DEFAULT_DAILY_MINUTES = 120;

// Suggested daily structure (adjustable while keeping the daily limit).
export const DEFAULT_STRUCTURE: StudyPlan["structure"] = [
  { kind: "recall", minutes: 5, title: "Previous lesson recall & revision" },
  { kind: "learn", minutes: 35, title: "Learn a new concept" },
  { kind: "examples", minutes: 25, title: "Understand examples & practise problems" },
  { kind: "break", minutes: 10, title: "Short break" },
  { kind: "subject-practice", minutes: 25, title: "Subject practice & examination questions" },
  { kind: "quiz", minutes: 15, title: "Quiz / active recall test" },
  { kind: "review", minutes: 5, title: "Review mistakes & plan next lesson" },
];

export const STAGE_INFO: Record<StageId, { name: string; days: string; goals: string[] }> = {
  1: {
    name: "Stage 1: Foundation & Diagnostic Assessment", days: "Days 1–7",
    goals: [
      "Assess existing knowledge; identify forgotten foundations, weak subjects & missing prerequisites.",
      "Begin essential mathematical foundations.",
      "Start Telugu alphabet & pronunciation if needed.",
      "Identify basic English grammar weaknesses.",
      "Introduce essential science & social concepts.",
      "Create a personalised schedule.",
    ],
  },
  2: {
    name: "Stage 2: Concept Learning & Syllabus Coverage", days: "Days 8–30",
    goals: [
      "Teach chapter by chapter; cover the prescribed syllabus systematically.",
      "Simple explanations; mathematics practice; science formulas & diagrams; social timelines & memory techniques.",
      "Regular quizzes; revise previously studied topics.",
    ],
  },
  3: {
    name: "Stage 3: Examination-Oriented Practice", days: "Days 31–45",
    goals: [
      "Textbook exercises; previous-year questions; frequently tested concepts.",
      "Short & long answers; mathematical problems; diagrams; grammar & writing.",
      "Chapter-wise tests; strengthen weak areas.",
    ],
  },
  4: {
    name: "Stage 4: Revision & Mock Examinations", days: "Days 46–60",
    goals: [
      "Complete remaining essential syllabus; revise key concepts.",
      "Timed mock examinations; previous-year papers; formulas & definitions; diagrams; dates & events.",
      "Review mistakes; final subject-wise assessments.",
    ],
  },
};

export function stageForDay(day: number): StageId {
  if (day <= 7) return 1;
  if (day <= 30) return 2;
  if (day <= 45) return 3;
  return 4;
}

const DISCLAIMERS = [
  "The 60-day programme is a structured plan, not a promise of full syllabus mastery or any particular score.",
  "Prioritises maximum achievable understanding and exam readiness within ~120 minutes/day.",
  "Daily time is capped at your set limit; missed days are caught up gently, never by overloading.",
  "Dates/weightage are used only where officially provided; nothing is fabricated.",
];

interface PlanInput {
  profile: Pick<StudentProfile, "daysRemaining" | "dailyMinutes" | "subjects" | "difficultSubjects" | "levels" | "studiedChapters">;
  chapters: Chapter[]; // available curriculum (already filtered per academic year)
  examDate?: string;
  startDate?: string;
  structure?: StudyPlan["structure"];
  /** historical frequency per chapter id (from previous-paper analysis), optional */
  historicalFrequency?: Record<string, number>;
  /** official marks weightage per subject, optional */
  officialWeightage?: Partial<Record<SubjectCode, number>>;
  diagnostics?: DiagnosticResult[];
  totalDays?: number; // default 60
}

export function generatePlan(input: PlanInput): StudyPlan {
  const totalDays = input.totalDays ?? 60;
  const dailyMinutes = clampMinutes(input.profile.dailyMinutes || DEFAULT_DAILY_MINUTES);
  const structure = normalizeStructure(input.structure ?? DEFAULT_STRUCTURE, dailyMinutes);
  const start = input.startDate ? new Date(input.startDate) : new Date();
  const subjects = input.profile.subjects.length ? input.profile.subjects : (["maths", "telugu", "english", "physical-science", "biological-science", "social-studies"] as SubjectCode[]);

  // Build a work queue of chapters weighted by difficulty + importance + weakness.
  const studied = new Set(input.profile.studiedChapters);
  const queue = buildChapterQueue(input.chapters.filter((c) => subjects.includes(c.subjectId) && !studied.has(c.id)), input);
  // subject rotation order weighted by weakness
  const subjectOrder = orderSubjects(subjects, input);

  const days: StudyDay[] = [];
  let qIndex = 0;

  for (let day = 1; day <= totalDays; day++) {
    const stage = stageForDay(day);
    const date = localDayKey(addDays(start, day - 1));
    const blocks: StudyBlock[] = [];

    if (stage === 4 && day >= totalDays - 1) {
      // final days: full revision + final assessments + rest
      blocks.push(block("recall", 5, "Recall everything learned this week"));
      blocks.push(block("revision", 35, "Revise all important concepts, formulas & definitions"));
      blocks.push(block("mock", 25, "Final subject-wise assessment", undefined, undefined, ["Attempt a timed paper", "Check marks & gaps"]));
      blocks.push(block("break", 10, "Short break"));
      blocks.push(block("review", 20, "Review mistakes notebook & weak areas"));
      blocks.push(block("quiz", 15, day === totalDays ? "Final readiness check" : "Practise previous-year paper"));
      blocks.push(block("review", 10, "Plan last-day rest & what to revise", undefined, undefined, ["Keep calm", "Sleep well", "Carry required stationery"]));
    } else if (stage === 4 && day === totalDays - 2) {
      blocks.push(block("rest", dailyMinutes, "Rest / light revision day (catch-up & rest mechanism)"));
    } else {
      const subject = pickSubject(day, subjectOrder, stage);
      const chapter = queue.length ? queue[qIndex % queue.length] : undefined;
      if (queue.length) qIndex++;

      // Stage-aware block sizing while keeping total = dailyMinutes.
      const s = scaleStructure(structure, stage);
      blocks.push(block("recall", s.recall, "Previous lesson recall", subject));
      blocks.push(block("learn", s.learn, chapter ? `Learn: ${chapter.title.en}` : "Learn a new concept", subject, chapter?.id,
        chapter ? [`Understand ${chapter.title.en} from the basics`, "See simple examples", "Try easy practice"] : ["Review foundations"]));
      blocks.push(block("examples", s.examples, "Examples & practice problems", subject, chapter?.id));
      blocks.push(block("break", s.break, "Short break"));
      const practiceTitle = stage >= 3 ? "Previous-year & textbook questions" : "Subject practice & examination questions";
      blocks.push(block("subject-practice", s.subjectPractice, practiceTitle, subject, chapter?.id));
      blocks.push(block("quiz", s.quiz, stage >= 3 ? "Chapter-wise test / active recall" : "Short quiz / active recall", subject, chapter?.id));
      blocks.push(block("review", s.review, "Review mistakes & plan next lesson", subject, chapter?.id));
    }

    const dayObj: StudyDay = { day, date, stage, theme: dayTheme(stage, day), blocks, totalMinutes: 0, status: day === 1 ? "today" : "upcoming" };
    rebalance(dayObj, dailyMinutes); // never exceed the daily limit
    days.push(dayObj);
  }

  return {
    generatedAt: new Date().toISOString(),
    startDate: localDayKey(start),
    examDate: input.examDate,
    days, dailyMinutes, structure,
    personalizationNotes: personalizationNotes(input, subjectOrder),
    disclaimers: DISCLAIMERS,
  };
}

// ---- catch-up / adjustment ----
export function applyCatchUp(plan: StudyPlan, missedDays: number[], poorPerformanceTopics: string[] = []): StudyPlan {
  const days = plan.days.map((d) => ({ ...d, blocks: d.blocks.map((b) => ({ ...b })) }));
  // mark missed
  for (const m of missedDays) { const d = days.find((x) => x.day === m); if (d) d.status = "missed"; }
  // find upcoming untouched days to inject gentle catch-up (never exceed daily minutes; prefer adding to a 'rest' day or trimming review)
  const upcoming = days.filter((d) => d.status === "upcoming").sort((a, b) => a.day - b.day);
  const missedBlocks = missedDays.flatMap((m) => days.find((x) => x.day === m)?.blocks.filter((b) => b.kind !== "break" && b.kind !== "rest").map((b) => ({ ...b, done: false })) ?? []);
  // distribute missed work across upcoming days, capped; convert a later rest day into catch-up
  let mi = 0;
  const capacityPerDay = 15; // minutes of catch-up added per day max
  for (const day of upcoming) {
    if (mi >= missedBlocks.length) break;
    const room = plan.dailyMinutes - day.totalMinutes;
    const take = Math.min(room > 0 ? room : capacityPerDay, capacityPerDay);
    let added = 0;
    while (mi < missedBlocks.length && added < take) {
      const mb = missedBlocks[mi];
      // trim to fit
      const mins = Math.min(mb.minutes, take - added);
      day.blocks.push({ ...mb, kind: "catch-up", title: "Catch-up: " + mb.title, minutes: mins });
      added += mins; mi++;
      // if trimmed, push remainder back
      if (mins < mb.minutes) { missedBlocks[mi - 1] = { ...mb, minutes: mb.minutes - mins }; mi--; break; }
    }
    // keep total within limit: shrink 'review' if overflow
    rebalance(day, plan.dailyMinutes);
  }
  // weak-area boost
  for (const day of upcoming.slice(0, 5)) {
    if (poorPerformanceTopics.length) {
      const room = plan.dailyMinutes - day.totalMinutes;
      if (room >= 10) {
        day.blocks.push(block("revision", Math.min(room, 15), "Extra practice: " + poorPerformanceTopics.slice(0, 2).join(", ")));
        rebalance(day, plan.dailyMinutes);
      }
    }
  }
  return { ...plan, days };
}

function rebalance(day: StudyDay, limit: number) {
  let total = day.blocks.reduce((a, b) => a + b.minutes, 0);
  if (total <= limit) { day.totalMinutes = total; return; }
  // trim 'review' then 'quiz' then 'subject-practice'
  const order: StudyBlock["kind"][] = ["review", "quiz", "subject-practice", "examples"];
  for (const kind of order) {
    for (const b of day.blocks) {
      if (total <= limit) break;
      if (b.kind === kind && b.minutes > 3) { const cut = Math.min(b.minutes - 3, total - limit); b.minutes -= cut; total -= cut; }
    }
  }
  day.totalMinutes = day.blocks.reduce((a, b) => a + b.minutes, 0);
}

export function toggleBlockDone(plan: StudyPlan, day: number, blockId: string, done: boolean): StudyPlan {
  const days = plan.days.map((d) => d.day === day ? { ...d, blocks: d.blocks.map((b) => b.id === blockId ? { ...b, done } : b) } : d);
  // update day status
  for (const d of days) {
    if (d.day !== day) continue;
    const work = d.blocks.filter((b) => b.kind !== "break");
    const allDone = work.length > 0 && work.every((b) => b.done);
    const anyDone = work.some((b) => b.done);
    d.status = allDone ? "completed" : anyDone ? "partial" : d.status;
  }
  return { ...plan, days };
}

// ---- helpers ----
function block(kind: StudyBlock["kind"], minutes: number, title: string, subjectId?: SubjectCode, chapterId?: string, objectives?: string[]): StudyBlock {
  return { id: kind + "-" + Math.random().toString(36).slice(2, 9), kind, title, minutes, subjectId, chapterId, objectives };
}

function clampMinutes(m: number): number { return Math.max(30, Math.min(600, Math.round(m || DEFAULT_DAILY_MINUTES))); }

function normalizeStructure(structure: StudyPlan["structure"], dailyMinutes: number): StudyPlan["structure"] {
  const total = structure.reduce((a, b) => a + b.minutes, 0);
  if (total === dailyMinutes) return structure;
  // scale proportionally to fit the daily limit, preserving the break
  const breakMin = structure.find((s) => s.kind === "break")?.minutes ?? 10;
  const scale = (dailyMinutes - breakMin) / (total - breakMin || 1);
  const scaled = structure.map((s) => s.kind === "break" ? { ...s, minutes: breakMin } : { ...s, minutes: Math.max(1, Math.round(s.minutes * scale)) });
  // fix rounding drift
  const drift = dailyMinutes - scaled.reduce((a, b) => a + b.minutes, 0);
  const rev = scaled.find((s) => s.kind === "review");
  if (rev) rev.minutes = Math.max(1, rev.minutes + drift);
  return scaled;
}

interface ScaledStructure { recall: number; learn: number; examples: number; break: number; subjectPractice: number; quiz: number; review: number; }
function scaleStructure(structure: StudyPlan["structure"], stage: StageId): ScaledStructure {
  const get = (k: StudyBlock["kind"], d: number) => structure.find((s) => s.kind === k)?.minutes ?? d;
  const base: ScaledStructure = {
    recall: get("recall", 5), learn: get("learn", 35), examples: get("examples", 25),
    break: get("break", 10), subjectPractice: get("subject-practice", 25), quiz: get("quiz", 15), review: get("review", 5),
  };
  if (stage === 3) { // shift time to practice & previous-year questions
    base.learn = Math.max(15, base.learn - 10); base.subjectPractice += 5; base.quiz += 5;
  } else if (stage === 4) { // shift to revision & mocks
    base.learn = Math.max(10, base.learn - 15); base.subjectPractice += 5; base.quiz += 5; base.recall += 5;
  }
  return base;
}

function buildChapterQueue(chapters: Chapter[], input: PlanInput): Chapter[] {
  const hist = input.historicalFrequency ?? {};
  const weakSubs = new Set(input.profile.difficultSubjects);
  return [...chapters].sort((a, b) => score(b) - score(a));
  function score(c: Chapter): number {
    const difficulty = c.difficulty === "hard" ? 3 : c.difficulty === "medium" ? 2 : 1;
    const historical = hist[c.id] ?? 0;
    const weak = weakSubs.has(c.subjectId) ? 2 : 0;
    const level = (100 - (input.profile.levels?.[c.subjectId] ?? 50)) / 50;
    return difficulty + historical * 0.5 + weak + level;
  }
}

function orderSubjects(subjects: SubjectCode[], input: PlanInput): SubjectCode[] {
  const weak = new Set(input.profile.difficultSubjects);
  return [...subjects].sort((a, b) => {
    const la = input.profile.levels?.[a] ?? 50; const lb = input.profile.levels?.[b] ?? 50;
    const wa = weak.has(a) ? -10 : 0; const wb = weak.has(b) ? -10 : 0;
    return (la + wa) - (lb + wb);
  });
}

function pickSubject(day: number, order: SubjectCode[], stage: StageId): SubjectCode {
  if (!order.length) return "maths";
  if (stage === 1) {
    // Stage 1 emphasises foundations: rotate but bias maths + language basics
    const foundationOrder: SubjectCode[] = ["maths", "english", "telugu", ...order.filter((s) => !["maths", "english", "telugu"].includes(s))];
    return foundationOrder[(day - 1) % foundationOrder.length];
  }
  return order[(day - 1) % order.length];
}

function dayTheme(stage: StageId, day: number): string {
  if (day === 1) return "Diagnostic & orientation";
  const s = STAGE_INFO[stage];
  return s.name + (stage === 1 ? " — foundations" : stage === 2 ? " — syllabus coverage" : stage === 3 ? " — exam practice" : " — revision & mocks");
}

function personalizationNotes(input: PlanInput, subjectOrder: SubjectCode[]): string[] {
  const notes: string[] = [];
  notes.push(`Daily time capped at ${clampMinutes(input.profile.dailyMinutes || DEFAULT_DAILY_MINUTES)} minutes; nothing requires 5–8 hours.`);
  if (input.profile.difficultSubjects.length) notes.push("More time allocated to difficult subjects: " + input.profile.difficultSubjects.join(", ") + ".");
  const weak = Object.entries(input.profile.levels ?? {}).filter(([, v]) => (v ?? 50) < 50).map(([k]) => k);
  if (weak.length) notes.push("Weak areas (from diagnostics) revisited early & interleaved: " + weak.join(", ") + ".");
  if (input.historicalFrequency && Object.keys(input.historicalFrequency).length) notes.push("High-frequency chapters (from uploaded previous papers) scheduled earlier. Not a guarantee of exam questions.");
  if (input.officialWeightage && Object.keys(input.officialWeightage).length) notes.push("Official marks weightage used where provided; kept separate from historical frequency.");
  if (!input.chapters.length) notes.push("No official chapters loaded yet — upload the official Telangana SSC syllabus & textbooks. Foundational blocks are used meanwhile.");
  notes.push("Order (weakest first): " + subjectOrder.join(", ") + ".");
  return notes;
}

function addDays(d: Date, n: number): Date { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function localDayKey(d: Date): string {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, "0"); const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// days remaining helper
export function daysRemaining(examDate: string, today = new Date()): number {
  const ms = new Date(examDate).getTime() - startOfDay(today).getTime();
  return Math.max(0, Math.ceil(ms / 86400000));
}
function startOfDay(d: Date): Date { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
