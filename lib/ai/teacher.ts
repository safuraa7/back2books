// "My Personal Teacher" — AI tutor. Source-grounded, honest, no hallucination.
// Uses approved content + uploaded documents as primary reference. Cites sources.
// Adapts level; on "I still don't understand" uses a DIFFERENT approach.

import type { Lang, SourceCitation } from "../types";
import { getProvider } from "./provider";
import { retrieve, type RetrievedChunk } from "./retrieve";
import { solveMath } from "../math";
import { translate, langName } from "./translate";
import { gradeAnswer, AI_ESTIMATE_DISCLAIMER, type GradeInput } from "./answer-grade";
import type { DocChunk } from "../types";

export type TeacherMode =
  | "teach-from-zero" | "simple" | "examples" | "step-by-step" | "diagram"
  | "board" | "short-notes" | "test-understanding" | "solve" | "explain-diagram"
  | "translate" | "check-answer" | "memorise" | "important-questions" | "revision-notes";

export const TEACHER_MODES: { id: TeacherMode; labelKey: string }[] = [
  { id: "teach-from-zero", labelKey: "teachFromZero" },
  { id: "simple", labelKey: "simpleLanguage" },
  { id: "examples", labelKey: "withExamples" },
  { id: "step-by-step", labelKey: "stepByStep" },
  { id: "diagram", labelKey: "withDiagram" },
  { id: "board", labelKey: "forBoard" },
  { id: "short-notes", labelKey: "shortNotes" },
  { id: "test-understanding", labelKey: "testUnderstanding" },
];

export interface TeacherRequest {
  message: string;
  mode?: TeacherMode;
  /** teaching/explanation language */
  lang?: Lang;
  /** student level 0..100 */
  level?: number;
  subject?: string;
  /** RAG context */
  chunks?: DocChunk[];
  docs?: import("../types").UploadedDocument[];
  academicYear?: string;
  /** set true when student repeats "I still don't understand" */
  stillConfused?: boolean;
  /** for check-answer */
  answerCheck?: Omit<GradeInput, "question" | "studentAnswer"> & { studentAnswer: string };
}

export interface TeacherAnswer {
  answer: string;
  mode: TeacherMode;
  citations: SourceCitation[];
  /** official vs AI-generated distinction */
  groundedInOfficial: boolean;
  uncertainty?: string;
  /** quiz question appended when testing understanding */
  checkQuestion?: string;
  /** for math */
  mathSteps?: { description: string; expression: string }[];
  /** which provider produced it */
  provider: string;
  /** answer-writing feedback when check-answer */
  feedback?: ReturnType<typeof gradeAnswer>;
  disclaimer: string;
}

const SAFETY_SYSTEM = `You are "My Personal Teacher" for Class 10 (Telangana SSC) students, including students with long education gaps and zero prior knowledge.
RULES (never break):
- Use ONLY the provided source context for facts. If context is insufficient, say you are not certain and suggest checking the official textbook. NEVER invent facts, dates, formulas, marks weightage, or previous-year questions.
- Clearly mark official (from uploaded official materials) vs AI-generated practice.
- Cite source (textbook, chapter, page) when available.
- Teach from zero; simple language; no shaming; short encouraging tone.
- Validate any mathematics. Show steps. Never state a wrong calculation.
- Answer in the requested language with simple natural phrasing; preserve original subject terminology.
- This is educational; AI answers are estimates, not official examiner evaluation.`;

export async function askTeacher(req: TeacherRequest): Promise<TeacherAnswer> {
  const lang: Lang = req.lang ?? "en";
  const mode: TeacherMode = req.stillConfused ? remapConfused(req.mode ?? "simple") : (req.mode ?? "simple");

  // ---- answer checking ----
  if (mode === "check-answer" && req.answerCheck) {
    const feedback = gradeAnswer({ question: req.message, ...req.answerCheck });
    return { answer: formatFeedback(feedback), mode, citations: [], groundedInOfficial: !!req.answerCheck.officialAnswer, provider: "local", feedback, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }

  // ---- mathematics detection ----
  const math = tryMath(req.message);
  if (math) {
    let answer = `**Answer: ${math.resultText}**\n\n` + math.steps.map((s, i) => `${i + 1}. ${s.description}  \n   \`${s.expression}\``).join("\n");
    answer += `\n\n${math.note}`;
    if (mode === "simple" || req.stillConfused) answer += "\n\n*Try a similar problem yourself, then check.*";
    return { answer, mode, citations: [], groundedInOfficial: false, provider: "local-math", mathSteps: math.steps, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }

  // ---- retrieval (RAG) ----
  const retrieved: RetrievedChunk[] = retrieve(req.message, [{ chunks: req.chunks ?? [], docs: req.docs, academicYear: req.academicYear }], { academicYear: req.academicYear, topK: 5 });
  const citations = retrieved.map((r) => r.citation);
  const groundedInOfficial = citations.some((c) => c.kind === "official-syllabus" || c.kind === "textbook" || c.kind === "answer-key" || c.kind === "marking-scheme");
  const context = retrieved.map((r, i) => `[Source ${i + 1}] ${r.text}`).join("\n\n");

  const provider = getProvider();
  if (provider.available) {
    const userPrompt = buildPrompt(req, mode, context);
    const out = await provider.complete([{ role: "system", content: SAFETY_SYSTEM }, { role: "user", content: userPrompt }], { temperature: 0.2, maxTokens: 1400 });
    if (out.trim()) {
      return { answer: out.trim(), mode, citations, groundedInOfficial, provider: provider.name, disclaimer: AI_ESTIMATE_DISCLAIMER, uncertainty: groundedInOfficial ? undefined : "No verified source found; treat as AI-generated explanation and confirm with official textbook." };
    }
  }

  // ---- offline local teacher ----
  const local = buildLocalAnswer(req, mode, retrieved);
  let answer = local.answer;
  if (mode === "translate") {
    const tr = await translate(req.message, lang, "en");
    return { answer: tr.text, mode, citations, groundedInOfficial, provider: "local", uncertainty: tr.note, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }
  if (lang !== "en") {
    const tr = await translate(answer, lang, "en");
    answer = tr.machineTranslated ? tr.text : answer + `\n\n(Translation provider not configured; original shown in English. Requested language: ${langName(lang)}.)`;
  }
  return { answer, mode, citations, groundedInOfficial, provider: "local-offline", uncertainty: groundedInOfficial ? undefined : "Not verified against an official source; treat as starter/AI explanation and check the official textbook.", disclaimer: AI_ESTIMATE_DISCLAIMER };
}

function remapConfused(mode: TeacherMode): TeacherMode {
  // On "I still don't understand", switch to a DIFFERENT approach, not repetition.
  if (mode === "step-by-step") return "examples";
  if (mode === "examples") return "diagram";
  if (mode === "diagram") return "teach-from-zero";
  if (mode === "teach-from-zero") return "simple";
  return "examples";
}

function tryMath(message: string) {
  const m = message.trim();
  // crude detection: expression/equation containing digits & operator, or % of
  const looksMath = /\d/.test(m) && (/[+\-*/=^%]/.test(m) || /%\s*of/i.test(m)) && m.length < 120 && !/\b(telugu|english|history|science|meaning|definition)\b/i.test(m);
  if (!looksMath) return null;
  // extract the mathy core
  const core = m.match(/[0-9x().\s+\-*/^%=]+/g)?.sort((a, b) => b.length - a.length)[0]?.trim();
  if (!core || core.length < 2) return null;
  const sol = solveMath(core);
  return sol.ok ? sol : null;
}

function buildPrompt(req: TeacherRequest, mode: TeacherMode, context: string): string {
  const levelNote = req.level !== undefined ? `Student level ~${Math.round(req.level)}/100; adjust simplicity.` : "Assume possibly zero prior knowledge.";
  return `Teaching language: ${langName(req.lang ?? "en")}. Subject: ${req.subject ?? "unspecified"}. Mode: ${mode}. ${levelNote}
${req.stillConfused ? "The student said they STILL DON'T UNDERSTAND. Use a DIFFERENT approach from before (e.g., simpler words, fresh analogy, diagram description, step-by-step, or re-teach from zero). Do not repeat the same explanation." : ""}

Mode instructions:
- teach-from-zero: assume no prior knowledge; build up.
- simple: very simple language.
- examples: include real-life + solved examples.
- step-by-step: numbered steps.
- diagram: describe a diagram + what to draw/label.
- board: board-exam style, keywords, marks-wise answer structure.
- short-notes: concise bullet notes.
- test-understanding: teach briefly then ask 1-2 check questions.

SOURCE CONTEXT (approved content; use only this for facts; cite):
${context || "(no uploaded source found — be honest about uncertainty; do not invent official facts)"}

STUDENT MESSAGE:
${req.message}

Respond in ${langName(req.lang ?? "en")}. Preserve original terminology. Mark official vs AI-generated.`;
}

function buildLocalAnswer(req: TeacherRequest, mode: TeacherMode, retrieved: RetrievedChunk[]): { answer: string } {
  const topic = req.message.trim();
  const src = retrieved[0]?.text;
  const cite = retrieved[0]?.citation;
  const citeStr = cite ? `\n\n*Source: ${cite.documentTitle ?? cite.kind}${cite.chapter ? ", " + cite.chapter : ""}${cite.page ? ", p." + cite.page : ""}*` : "";
  const verified = retrieved.length ? `Based on the material in your library:\n\n> ${src?.slice(0, 600) ?? ""}` : "";

  let body = "";
  switch (mode) {
    case "teach-from-zero":
      body = `Let's start from zero.\n\n**The big idea:** ${topic}.\n\nImagine you are learning this for the first time — no prior knowledge needed. We will go step by step.`;
      break;
    case "short-notes":
      body = `**Short notes — ${topic}**\n\n- Key point 1\n- Key point 2\n- Key point 3\n- Remember the keywords for board answers.`;
      break;
    case "diagram":
      body = `**Diagram help — ${topic}**\n\nDraw a clear, labelled diagram. Label every part. Practise identifying each label. (If you upload a clear image, I can explain the diagram parts.)`;
      break;
    case "board":
      body = `**Board-exam answer structure — ${topic}**\n\n1. Definition/one-line intro.\n2. Key points (use correct terminology).\n3. Example.\n4. Diagram if relevant.\n5. Conclusion. Marks are given per keyword/point.`;
      break;
    case "test-understanding":
      body = `Let me check your understanding of **${topic}**.\n\n1. In your own words, what does it mean?\n2. Give one simple example.\n\nAnswer, and I'll tell you what's right and gently correct what's not.`;
      break;
    default:
      body = `**${topic}**\n\nSimple explanation: I'll explain this clearly and simply. ${src ? "" : "I don't have a verified source for this exact question in your library yet."}`;
  }
  const verifiedNote = verified ? "\n\n" + verified : "";
  const honesty = retrieved.length ? "" : "\n\n*I'm not certain; this is a general explanation, not from a verified official source. Please check your textbook or upload the official page.*";
  return { answer: body + verifiedNote + citeStr + honesty };
}

function formatFeedback(f: ReturnType<typeof gradeAnswer>): string {
  return [
    `**Estimated marks:** ${f.estimatedMarksRange?.[0]}–${f.estimatedMarksRange?.[1]} / ${f.officialMarks ?? ""}`,
    `Accuracy ~${f.accuracy}%, Completeness ~${f.completeness}%, Structure ~${f.structureScore}%, Grammar ~${f.grammarScore}%.`,
    f.keywordsPresent.length ? `Keywords present: ${f.keywordsPresent.join(", ")}.` : "",
    f.keywordsMissing.length ? `Possible missing keywords: ${f.keywordsMissing.slice(0, 6).join(", ")}.` : "",
    f.missingPoints.length ? `Missing points: ${f.missingPoints.join("; ")}.` : "",
    f.suggestions.length ? `Suggestions: ${f.suggestions.join(" ")}` : "",
    "\n" + f.disclaimer,
  ].filter(Boolean).join("\n");
}
