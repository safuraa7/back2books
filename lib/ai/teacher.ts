// "My Personal Teacher" — AI tutor. Source-grounded, honest, no hallucination.
// Uses approved content + uploaded documents as primary reference. Cites sources.
// Adapts level; on "I still don't understand" uses a DIFFERENT approach.

import type { Lang, SourceCitation } from "../types";
import { getProvider } from "./provider";
import { retrieve, chunkText, type RetrievedChunk } from "./retrieve";
import { solveMath } from "../math";
import { translate, langName } from "./translate";
import { gradeAnswer, AI_ESTIMATE_DISCLAIMER, type GradeInput } from "./answer-grade";
import type { DocChunk } from "../types";

export type TeacherMode =
  | "teach-from-zero" | "simple" | "examples" | "step-by-step" | "diagram"
  | "board" | "short-notes" | "test-understanding" | "solve" | "explain-diagram"
  | "translate" | "check-answer" | "memorise" | "important-questions" | "revision-notes"
  | "practice-questions" | "summarize-chapter";

export const TEACHER_MODES: { id: TeacherMode; labelKey: string }[] = [
  { id: "teach-from-zero", labelKey: "teachFromZero" },
  { id: "simple", labelKey: "simpleLanguage" },
  { id: "examples", labelKey: "withExamples" },
  { id: "step-by-step", labelKey: "stepByStep" },
  { id: "board", labelKey: "forBoard" },
  { id: "short-notes", labelKey: "shortNotes" },
  { id: "practice-questions", labelKey: "practiceQuestions" },
  { id: "memorise", labelKey: "helpMemorise" },
  { id: "summarize-chapter", labelKey: "summariseChapter" },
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
  /** recent conversation, for genuine follow-up questions */
  history?: { role: "user" | "teacher"; text: string }[];
  /** student-supplied material for THIS request (e.g. a photographed page).
   *  Ephemeral: never stored, never treated as official library content. */
  attachedText?: string;
  attachedName?: string;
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
  // An explicit request inside the message ("explain that in Telugu") wins
  // over the saved teaching-language preference.
  const lang: Lang = detectLanguageRequest(req.message) ?? req.lang ?? "en";
  const mode: TeacherMode = req.stillConfused ? remapConfused(req.mode ?? "simple") : (req.mode ?? "simple");
  // Material the student attached to THIS request (e.g. a photographed page).
  // It is used as context with a clear non-official label and never stored.
  const attachedText = (req.attachedText ?? "").replace(/^\uFEFF/, "").trim();

  // ---- answer checking ----
  if (mode === "check-answer" && req.answerCheck) {
    const feedback = gradeAnswer({ question: req.message, ...req.answerCheck });
    return { answer: formatFeedback(feedback), mode, citations: [], groundedInOfficial: !!req.answerCheck.officialAnswer, provider: "local", feedback, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }

  // ---- mathematics detection ----
  const math = tryMath(attachedText || req.message);
  if (math) {
    let answer = `**Answer: ${math.resultText}**\n\n` + math.steps.map((s, i) => `${i + 1}. ${s.description}  \n   \`${s.expression}\``).join("\n");
    answer += `\n\n${math.note}`;
    if (mode === "simple" || req.stillConfused) answer += "\n\n*Try a similar problem yourself, then check.*";
    return { answer, mode, citations: [], groundedInOfficial: false, provider: "local-math", mathSteps: math.steps, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }

  // ---- small talk / capabilities (no source lookup needed) ----
  const smallTalk = handleSmallTalk(req.message);
  if (smallTalk) {
    return { answer: smallTalk, mode, citations: [], groundedInOfficial: false, provider: "local", disclaimer: AI_ESTIMATE_DISCLAIMER };
  }

  // ---- retrieval (RAG) ----
  // A follow-up such as "explain that in Telugu" has no topic words of its own.
  // Add the previous student question only for genuine follow-ups, so an
  // unrelated new question cannot accidentally cite the previous source.
  const lastUserMessage = [...(req.history ?? [])].reverse().find((h) => h.role === "user")?.text?.trim();
  const followUp = !!lastUserMessage && isFollowUp(req.message);
  const retrievalQuery = followUp ? `${lastUserMessage}\n${req.message}` : req.message;
  const effectiveMessage = followUp ? lastUserMessage : req.message;
  const attachedChunks: RetrievedChunk[] = attachedText.length >= 40
    ? chunkText(attachedText, 1200).slice(0, 4).map((text, i) => ({
        text,
        score: 1,
        citation: {
          kind: "teacher" as const,
          documentTitle: (req.attachedName || "Your uploaded material").slice(0, 120),
          page: String(i + 1),
          note: "Student-provided for this request; not part of the official library.",
        },
      }))
    : [];
  const retrievedAll = attachedChunks.length
    ? attachedChunks
    : retrieve(retrievalQuery, [{ chunks: req.chunks ?? [], docs: req.docs, academicYear: req.academicYear }], { academicYear: req.academicYear, topK: 6 });
  // Reject weak matches: it is better to say "not found" than to cite an
  // unrelated paragraph and pretend it answers the question.
  const best = retrievedAll[0];
  const retrieved = attachedChunks.length
    ? attachedChunks
    : best && (best.score >= 0.55 || (best.vector ?? 0) >= 0.42) ? retrievedAll.filter((r) => r.score >= best.score * 0.45).slice(0, 5) : [];
  const citations = dedupeCitations(retrieved.map((r) => r.citation));
  const groundedInOfficial = citations.some((c) => c.kind === "official-syllabus" || c.kind === "textbook" || c.kind === "answer-key" || c.kind === "marking-scheme" || c.kind === "workbook");
  const context = retrieved.map((r, i) => `[Source ${i + 1}] ${r.citation.documentTitle ?? "document"}${r.citation.page ? ", page " + r.citation.page : ""}:\n${r.text}`).join("\n\n");

  // Strict grounding: without retrieved material we do NOT ask the LLM to
  // answer from general knowledge.
  if (retrieved.length === 0) {
    return {
      answer: noSourceAnswer(req.message),
      mode, citations: [], groundedInOfficial: false,
      provider: "local-source-guard",
      uncertainty: "Not found in the uploaded materials. No answer was invented.",
      disclaimer: AI_ESTIMATE_DISCLAIMER,
    };
  }

  const provider = getProvider();
  if (provider.available) {
    const userPrompt = buildPrompt({ ...req, lang }, mode, context) +
      (attachedChunks.length ? "\n\nThe source context above is material the student attached to THIS request. Treat it as the source, but mark it clearly as student-provided and NOT official." : "");
    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [{ role: "system", content: SAFETY_SYSTEM }];
    for (const h of (req.history ?? []).slice(-6)) messages.push({ role: h.role === "user" ? "user" : "assistant", content: h.text.slice(0, 1200) });
    messages.push({ role: "user", content: userPrompt });
    const out = await provider.complete(messages, { temperature: 0.2, maxTokens: 1400 });
    if (out.trim()) {
      return { answer: out.trim(), mode, citations, groundedInOfficial, provider: provider.name, disclaimer: AI_ESTIMATE_DISCLAIMER, uncertainty: attachedChunks.length ? "Based on the material you attached to this request — it is not official content and may contain OCR mistakes." : groundedInOfficial ? undefined : "This comes from non-official/starter material; confirm with your official textbook." };
    }
  }

  // ---- offline local teacher ----
  const local = buildLocalAnswer(followUp ? { ...req, message: effectiveMessage } : req, mode, retrieved);
  let answer = local.answer;
  if (mode === "translate") {
    const tr = await translate(attachedChunks.length ? attachedText.slice(0, 4000) : effectiveMessage, lang, "en");
    return { answer: tr.text, mode, citations, groundedInOfficial, provider: "local", uncertainty: tr.note, disclaimer: AI_ESTIMATE_DISCLAIMER };
  }
  if (lang !== "en") {
    const tr = await translate(answer, lang, "en");
    answer = tr.machineTranslated ? tr.text : answer + `\n\n(Translation provider not configured; original shown in English. Requested language: ${langName(lang)}.)`;
  }
  return { answer, mode, citations, groundedInOfficial, provider: "local-offline", uncertainty: attachedChunks.length ? "Based on the material you attached to this request — it is not official content and may contain OCR mistakes." : groundedInOfficial ? undefined : "Not verified against an official source; treat as starter/AI explanation and check the official textbook.", disclaimer: AI_ESTIMATE_DISCLAIMER };
}

function detectLanguageRequest(message: string): Lang | null {
  const m = message.toLowerCase();
  if (/\b(?:in|into|to)\s+telugu\b/.test(m) || m.includes("తెలుగులో")) return "te";
  if (/\b(?:in|into|to)\s+hindi\b/.test(m) || m.includes("हिंदी में")) return "hi";
  if (/\b(?:in|into|to)\s+urdu\b/.test(m) || m.includes("اردو میں")) return "ur";
  if (/\b(?:in|into|to)\s+english\b/.test(m) || m.includes("ఇంగ్లీషులో")) return "en";
  return null;
}

function isFollowUp(message: string): boolean {
  const m = message.toLowerCase().trim();
  if (!m) return false;
  return /^(explain (that|this|it)|translate|say (that|this|it)|in (telugu|hindi|urdu|english)|simpler|more (detail|details|examples?)|why\??|how\??|what do you mean|i (still )?don'?t understand|again|continue|go on)/i.test(m);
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
- practice-questions: generate 3-5 practice questions strictly from the source context, with answers; mark them AI-generated, not official.
- memorise: give a short memory plan, keywords and a mnemonic based only on the source.
- summarize-chapter: summarise only the provided source context.
- test-understanding: teach briefly then ask 1-2 check questions.

SOURCE CONTEXT (approved content; use only this for facts; cite):
${context || "(no uploaded source found — be honest about uncertainty; do not invent official facts)"}

STUDENT MESSAGE:
${req.message}

Respond in ${langName(req.lang ?? "en")}. Preserve original terminology. Mark official vs AI-generated.`;
}

function splitSentences(text: string): string[] {
  return text.replace(/\s+/g, " ").split(/(?<=[.!?।])\s+/).map((s) => s.trim()).filter((s) => s.length > 25);
}

function citationLine(c: SourceCitation): string {
  const kind = c.kind === "textbook" || c.kind === "official-syllabus" ? "official" : c.kind === "teacher" && c.note ? "student upload" : c.kind.replace(/-/g, " ");
  return `${c.documentTitle ?? "uploaded document"}${c.chapter ? " · " + c.chapter : ""}${c.page ? " · p. " + c.page : ""} (${kind})`;
}

function dedupeCitations(list: SourceCitation[]): SourceCitation[] {
  const seen = new Set<string>();
  return list.filter((c) => {
    const k = `${c.documentTitle}|${c.chapter}|${c.page}`;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).slice(0, 4);
}

function buildLocalAnswer(req: TeacherRequest, mode: TeacherMode, retrieved: RetrievedChunk[]): { answer: string } {
  const topic = req.message.trim().replace(/\s+/g, " ").slice(0, 180);
  const sources = dedupeCitations(retrieved.map((r) => r.citation));
  const sourceText = retrieved.map((r) => r.text).join(" ");
  const sentences = splitSentences(sourceText);
  const excerpt = (n = 3) => sentences.slice(0, n).join(" ");
  const bullets = sentences.slice(0, 6).map((s) => `- ${s}`);
  const citeStr = sources.length ? "\n\n**Sources**\n" + sources.map((c) => `- ${citationLine(c)}`).join("\n") : "";
  const sourceNote = (req.attachedText?.trim().length ?? 0) >= 40
    ? "\n\n*This answer is based only on the material you attached to this request. It is not official content and may contain OCR mistakes.*"
    : "\n\n*This answer is quoted/structured only from your uploaded material. If something is missing, upload the relevant textbook page.*";

  let body = "";
  switch (mode) {
    case "short-notes":
    case "revision-notes":
      body = `**Short notes: ${topic}**\n\n${bullets.join("\n") || "- " + excerpt()}`;
      break;
    case "board":
      body = `**Exam-ready points: ${topic}**\n\nAnswer in this order:\n1. One-line definition (use the wording from your textbook).\n2. Key points below.\n3. Example / diagram if the question asks for it.\n\n**From your material**\n${bullets.join("\n") || "- " + excerpt()}`;
      break;
    case "examples":
      body = `**Examples from your material: ${topic}**\n\n${sentences.filter((s) => /example|for instance|e\.g\.|suppose|consider/i.test(s)).slice(0, 4).map((s) => "- " + s).join("\n") || bullets.join("\n") || excerpt()}`;
      break;
    case "diagram":
      body = `**Diagram help: ${topic}**\n\nWhat your material says:\n${bullets.join("\n") || excerpt()}\n\nWhen drawing: label every part using the exact terms above, keep proportions clear, and write the title.`;
      break;
    case "test-understanding":
      body = `**Check your understanding: ${topic}**\n\n1. Close the book and explain the idea above in your own words.\n2. Which keywords must appear in a board answer?\n3. Give one example or application.\n\nYour material says:\n> ${excerpt(2)}`;
      break;
    case "memorise":
      body = `**Memory plan: ${topic}**\n\n1. Read the source points aloud once.\n2. Cover them and say them from memory.\n3. Write only the keywords.\n\n**Key points**\n${bullets.join("\n") || excerpt()}\n\n**Trick:** turn the first letter of each keyword into a short phrase you can repeat.`;
      break;
    case "practice-questions":
      body = `**Practice from your material (AI-generated questions, not official)**\n\n${makeClozeQuestions(retrieved).join("\n")}\n\nAnswers are directly from the quoted source.`;
      break;
    case "summarize-chapter":
      body = `**Chapter summary: ${topic}**\n\n${bullets.join("\n") || excerpt()}`;
      break;
    case "teach-from-zero":
    case "simple":
    default:
      body = `**${topic}**\n\nHere is what your uploaded material says — explained simply:\n\n> ${excerpt(3)}\n\n**Remember:** read the quoted points once, then close the book and say them in your own words.`;
      break;
  }
  return { answer: body + citeStr + sourceNote };
}

function makeClozeQuestions(retrieved: RetrievedChunk[]): string[] {
  const out: string[] = [];
  for (const r of retrieved) {
    for (const s of splitSentences(r.text)) {
      const words = s.split(/\s+/).filter((w) => w.replace(/[^A-Za-z\u0C00-\u0C7F]/g, "").length >= 6);
      if (words.length < 3) continue;
      const target = words[Math.floor(words.length / 2)].replace(/[.,;:!?]$/, "");
      const masked = s.replace(target, "________");
      out.push(`${out.length + 1}. ${masked}\n   *Answer: ${target}*`);
      if (out.length >= 4) return out;
    }
  }
  return out.length ? out : ["Not enough source text to generate practice questions yet."];
}

function noSourceAnswer(topic: string): string {
  return `I couldn't find **"${topic.slice(0, 160)}"** in the uploaded textbooks, syllabus or papers, so I won't guess or invent an answer.\n\n**What you can do**\n- Upload the relevant official textbook page or PDF in **Admin → Upload material**.\n- Ask a narrower question (for example, name the chapter or the exact term).\n- Check the index of your official textbook and upload that page.\n\nOnce the source is in your library, ask again and I will answer with the book, chapter and page number.`;
}

function handleSmallTalk(message: string): string | null {
  const m = message.trim().toLowerCase();
  if (/^(hi|hello|hey|namaste|salaam|assalam|good (morning|afternoon|evening))\b/.test(m)) {
    return "Hello! I'm your Personal Teacher. Ask me about a chapter, paste a question, or upload a textbook page. I answer only from the official material you upload — and I'll tell you clearly when something isn't there.";
  }
  if (/^(thanks|thank you|thankyou|dhanyavad|shukriya)\b/.test(m)) {
    return "You're welcome. Keep going — small daily steps work. What shall we study next?";
  }
  if (/what can you do|how can you help|help me study/.test(m)) {
    return "I can:\n- Explain a topic from your uploaded textbooks, with book/chapter/page citations\n- Solve maths step by step\n- Make short notes, exam-ready points and practice questions from your sources\n- Translate explanations into English, Telugu, Hindi or Urdu\n- Test your understanding and gently correct mistakes\n\nUpload official material in Admin first; then ask anything from it.";
  }
  return null;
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
