// Previous-year question paper analyser. Heuristic, transparent, never invents.
// Separates official weightage vs historical frequency vs teacher vs AI.

import type { PYQAnalysis, Question, QuestionType, SubjectCode } from "./types";

export interface RawPaper {
  documentId: string;
  title: string;
  year?: string;
  subjectId?: SubjectCode;
  text: string;
}

// Keywords to map questions to chapters/topics (lightweight; admin can correct).
const CHAPTER_KEYWORDS: { chapter: string; words: string[] }[] = [
  { chapter: "Real Numbers", words: ["real number", "hcf", "lcm", "euclid", "prime", "irrational", "rational", "decimal expansion"] },
  { chapter: "Polynomials", words: ["polynomial", "zeroes", "zeros", "roots", "quadratic expression"] },
  { chapter: "Pair of Linear Equations", words: ["linear equation", "pair of", "substitution", "elimination"] },
  { chapter: "Quadratic Equations", words: ["quadratic", "discriminant", "roots of"] },
  { chapter: "Arithmetic Progression", words: ["arithmetic progression", "a.p", "nth term", "common difference", "sum of n terms"] },
  { chapter: "Triangles", words: ["triangle", "similar", "pythagoras", "bpt", "congruence"] },
  { chapter: "Coordinate Geometry", words: ["coordinate", "distance formula", "section formula", "midpoint", "slope"] },
  { chapter: "Trigonometry", words: ["trigonometr", "sin", "cos", "tan", "theta", "identity", "height", "distance"] },
  { chapter: "Circles", words: ["circle", "tangent", "chord", "radius", "secant"] },
  { chapter: "Constructions", words: ["construct", "construction", "divide a line", "tangent to a circle"] },
  { chapter: "Areas Related to Circles", words: ["area", "sector", "segment", "circumference"] },
  { chapter: "Surface Areas and Volumes", words: ["volume", "surface area", "cylinder", "cone", "sphere", "frustum"] },
  { chapter: "Statistics", words: ["mean", "median", "mode", "ogive", "frequency", "cumulative"] },
  { chapter: "Probability", words: ["probability", "chance", "event", "outcome", "dice", "coin"] },
];

export function extractQuestions(paper: RawPaper): Question[] {
  const text = paper.text.replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const questions: Question[] = [];
  let current = "";
  let currentMarks: number | null = null;
  let currentSection = "";

  const flush = () => {
    const q = current.trim();
    if (q.length >= 8) {
      const marks = currentMarks ?? inferMarks(q);
      questions.push({
        id: `${paper.documentId}-q${questions.length + 1}`,
        subjectId: paper.subjectId ?? inferSubject(q),
        text: cleanQuestionText(q),
        type: classifyType(q, marks),
        marks,
        answer: "", // filled from answer key if uploaded; never invented
        explanation: "",
        difficulty: "medium",
        source: "previous-paper",
        year: paper.year,
        sourcePaper: paper.title,
        topic: inferChapter(q),
        chapterId: undefined,
      });
    }
    current = ""; currentMarks = null;
  };

  for (const line of lines) {
    const sec = line.match(/section\s*[-–]?\s*([IVX0-9A-Za-z]+)/i);
    if (sec) { flush(); currentSection = sec[0]; continue; }
    const startMatch = line.match(/^(?:Q\.?\s*)?(\d{1,3})\s*[.)\]]\s*(.*)$/);
    const marksMatch = line.match(/\[\s*(\d{1,2})\s*(?:marks?|m)?\s*\]|\(\s*(\d{1,2})\s*marks?\s*\)/i);
    if (startMatch && !isLikelyContinuation(line)) {
      flush();
      current = startMatch[2] || "";
      if (marksMatch) currentMarks = Number(marksMatch[1] ?? marksMatch[2]);
    } else {
      current += (current ? " " : "") + line;
      if (marksMatch) currentMarks = Number(marksMatch[1] ?? marksMatch[2]);
    }
  }
  flush();
  return questions;
}

function isLikelyContinuation(line: string): boolean {
  // lines starting with lowercase or option markers are continuations
  return /^[a-z(]/.test(line) || /^[A-Da-d][.)]/.test(line);
}

function cleanQuestionText(q: string): string {
  return q.replace(/\[\s*\d+\s*(marks?|m)?\s*\]/gi, "").replace(/\(\s*\d+\s*marks?\s*\)/gi, "").replace(/\s+/g, " ").trim();
}

function inferMarks(q: string): number {
  if (/\[\s*1\s*\]|\(\s*1\s*mark/i.test(q)) return 1;
  if (/\[\s*2\s*\]|\(\s*2\s*marks/i.test(q)) return 2;
  if (/\[\s*4\s*\]|\(\s*4\s*marks/i.test(q)) return 4;
  if (/\[\s*8\s*\]|\(\s*8\s*marks/i.test(q)) return 8;
  return 2;
}

function classifyType(q: string, marks: number): QuestionType {
  const s = q.toLowerCase();
  if (/\b(a|b|c|d)\s*[.)]|choose the|select the|which of the following/i.test(q) && /\bA\b/.test(q)) return "mcq";
  if (/true or false|true\/false/i.test(s)) return "true-false";
  if (/fill in the blank|______|_____/.test(s)) return "fill-blank";
  if (/match the following|match the/i.test(s)) return "match";
  if (/draw|label|diagram|sketch|showing/i.test(s)) return "diagram-label";
  if (/difference between|differentiate|distinguish/i.test(s)) return "difference";
  if (/define|what is meant by|meaning of/i.test(s)) return "definition";
  if (/letter|application|notice|email/i.test(s)) return "letter";
  if (/essay|paragraph|write an/i.test(s) && marks >= 4) return "essay";
  if (/calculate|find|solve|prove|show that|\d\s*[+\-*/=]/i.test(s)) return "numerical";
  return marks >= 4 ? "long" : "short";
}

function inferSubject(q: string): SubjectCode {
  const s = q.toLowerCase();
  if (/triangle|polynomial|quadratic|trigonometr|probability|statistics|mean|matrix|geometry|equation|number system|arithmetic progression|circle|area|volume|coordinate/.test(s)) return "maths";
  if (/cell|tissue|life process|reproduction|heredity|evolution|nutrition|respiration|photosynthesis|human|brain|heart|kidney|ecosystem|biodiversity|biotechnolog/.test(s)) return "biological-science";
  if (/force|motion|light|electric|magnet|acid|base|salt|metal|reaction|equation|carbon|periodic|refraction|circuit|resistor|wave|gravitation|pressure|work|energy/.test(s)) return "physical-science";
  if (/history|geography|civics|economics|constitution|democracy|national|independence|movement|climate|soil|agriculture|industry|resource|map/.test(s)) return "social-studies";
  return "english";
}

export function inferChapter(q: string): string | undefined {
  const s = q.toLowerCase();
  for (const { chapter, words } of CHAPTER_KEYWORDS) {
    if (words.some((w) => s.includes(w))) return chapter;
  }
  return undefined;
}

// normalized form for repeated-question detection
export function normalizeQuestion(q: string): string {
  return q.toLowerCase()
    .replace(/\[\s*\d+\s*(marks?|m)?\s*\]/g, "")
    .replace(/\(\s*\d+\s*marks?\s*\)/g, "")
    .replace(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F\u0600-\u06FF ]/g, " ")
    .replace(/\s+/g, " ").trim();
}

function tokenSet(s: string): Set<string> { return new Set(normalizeQuestion(s).split(" ").filter((w) => w.length > 2).map((w) => w.replace(/s$/, ""))); }
export function similarity(a: string, b: string): number {
  const A = tokenSet(a); const B = tokenSet(b);
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter); // Jaccard
}

export interface AnalyzeInput {
  papers: RawPaper[];
  officialWeightage?: PYQAnalysis["officialWeightage"];
  teacherImportantQuestions?: Question[];
  /** chapters known from official syllabus, to flag insufficient evidence */
  knownChapters?: string[];
}

export function analyzePapers(input: AnalyzeInput): PYQAnalysis {
  const allQuestions: Question[] = [];
  for (const p of input.papers) allQuestions.push(...extractQuestions(p));

  const bySubject: Record<string, number> = {};
  const byChapter: Record<string, number> = {};
  const byType: Record<string, number> = {};
  const byYear: Record<string, number> = {};
  const topicCounts = new Map<string, number>();
  const chapterCounts = new Map<string, number>();
  const diagramCounts = new Map<string, { count: number; sources: string[] }>();
  const formulaCounts = new Map<string, number>();

  for (const q of allQuestions) {
    bySubject[q.subjectId] = (bySubject[q.subjectId] ?? 0) + 1;
    if (q.topic) { byChapter[q.topic] = (byChapter[q.topic] ?? 0) + 1; chapterCounts.set(q.topic, (chapterCounts.get(q.topic) ?? 0) + 1); }
    byType[q.type] = (byType[q.type] ?? 0) + 1;
    if (q.year) byYear[q.year] = (byYear[q.year] ?? 0) + 1;
    if (q.topic) topicCounts.set(q.topic, (topicCounts.get(q.topic) ?? 0) + 1);
    if (q.type === "diagram-label" || /diagram|draw|label/i.test(q.text)) {
      const name = (q.topic ?? "diagram").toLowerCase();
      const e = diagramCounts.get(name) ?? { count: 0, sources: [] };
      e.count++; if (q.sourcePaper && !e.sources.includes(q.sourcePaper)) e.sources.push(q.sourcePaper);
      diagramCounts.set(name, e);
    }
  }

  // repeated questions (exact + near-duplicate), with actual year + source paper
  const repeatedQuestions: PYQAnalysis["repeatedQuestions"] = [];
  const groups = new Map<string, Question[]>();
  for (const q of allQuestions) {
    const key = normalizeQuestion(q.text);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(q);
  }
  const seen = new Set<Question>();
  for (const [norm, qs] of groups) {
    if (qs.length >= 1) {
      // find near-duplicates across groups
      for (const [norm2, qs2] of groups) {
        if (norm === norm2) continue;
        if (similarity(norm, norm2) >= 0.8) { qs.push(...qs2); }
      }
    }
    const uniq = qs.filter((q) => { if (seen.has(q)) return false; seen.add(q); return true; });
    if (uniq.length >= 2) {
      repeatedQuestions.push({
        normalizedText: norm, text: uniq[0].text,
        occurrences: uniq.map((q) => ({ year: q.year, sourcePaper: q.sourcePaper, marks: q.marks })),
      });
    }
  }

  const frequentTopics = [...topicCounts.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count).slice(0, 25);
  const frequentChapters = [...chapterCounts.entries()].map(([chapter, count]) => ({ chapter, count })).sort((a, b) => b.count - a.count);
  const importantDiagrams = [...diagramCounts.entries()].map(([name, v]) => ({ name, count: v.count, sources: v.sources })).sort((a, b) => b.count - a.count);

  const known = input.knownChapters ?? [];
  const covered = new Set(frequentChapters.map((c) => c.chapter.toLowerCase()));
  const insufficientEvidence = known.filter((c) => !covered.has(c.toLowerCase()))
    .concat(frequentChapters.length === 0 ? ["No previous-year papers uploaded — historical frequency cannot be computed."] : []);

  const aiRecommendations: PYQAnalysis["aiRecommendations"] = [];
  for (const t of frequentTopics.slice(0, 8)) {
    aiRecommendations.push({ text: `Practise more: ${t.topic}`, reason: `Appears ${t.count} time(s) in uploaded papers. Historical frequency, not a guarantee.` });
  }
  for (const c of insufficientEvidence.slice(0, 5)) {
    aiRecommendations.push({ text: `Cover official syllabus: ${c}`, reason: "Not enough historical evidence; still required by the syllabus." });
  }

  return {
    generatedAt: new Date().toISOString(),
    papersAnalyzed: input.papers.map((p) => ({ documentId: p.documentId, title: p.title, year: p.year, subjectId: p.subjectId })),
    totalQuestions: allQuestions.length,
    bySubject, byChapter, byType, byYear,
    repeatedQuestions: repeatedQuestions.sort((a, b) => b.occurrences.length - a.occurrences.length).slice(0, 50),
    frequentTopics, frequentChapters, importantDiagrams,
    importantFormulas: [...formulaCounts.entries()].map(([name, count]) => ({ name, count })),
    officialWeightage: input.officialWeightage ?? null,
    teacherImportantQuestions: input.teacherImportantQuestions ?? [],
    aiRecommendations,
    disclaimers: [
      "No question is guaranteed to appear in the next examination.",
      "Official weightage, historical frequency, teacher-provided important questions and AI practice recommendations are shown separately.",
      "Analysis is computed only from uploaded papers; nothing is fabricated when sources are missing.",
      "Repeated questions show actual year and source paper.",
    ],
    insufficientEvidence,
  };
}
