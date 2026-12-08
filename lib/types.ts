// Core domain types for the Telangana SSC learning platform.
// All content can be organised per academic year / board so nothing from
// different syllabus versions is ever mixed.

export type Lang = "en" | "te" | "hi" | "ur";
export const LANGS: Lang[] = ["en", "te", "hi", "ur"];

export type LocalizedText = Partial<Record<Lang, string>> & { en: string };

export type Board = "Telangana SSC" | string;

export interface AcademicYear {
  id: string; // e.g. "2025-2026"
  label: string;
  board: Board;
  examDate?: string; // ISO date of Class 10 board exam, if known
  officialSyllabusLoaded: boolean;
  createdAt: string;
}

export type SubjectCode =
  | "maths"
  | "telugu"
  | "english"
  | "hindi"
  | "urdu"
  | "physical-science"
  | "biological-science"
  | "social-studies";

export interface Subject {
  id: SubjectCode;
  name: LocalizedText;
  nativeName?: string;
  icon: string;
  description: LocalizedText;
  /** Which languages this subject's content can be taught in. */
  streams?: string[];
  chapters: Chapter[];
  /** marks weightage if officially known; null => not fabricated */
  officialWeightageMarks?: number | null;
}

export interface Chapter {
  id: string;
  subjectId: SubjectCode;
  number: number;
  title: LocalizedText;
  /** false until verified against the official uploaded syllabus */
  official: boolean;
  /** Academic year this chapter belongs to */
  academicYear?: string;
  topics: Topic[];
  difficulty: "easy" | "medium" | "hard";
  /** historical frequency derived from uploaded previous papers; null if no evidence */
  historicalFrequency?: number | null;
  sourceDocIds?: string[];
}

export interface Topic {
  id: string;
  chapterId: string;
  title: LocalizedText;
  lessons: Lesson[];
  order: number;
}

export type ContentSource =
  | "official-syllabus"
  | "textbook"
  | "workbook"
  | "notebook"
  | "previous-paper"
  | "answer-key"
  | "marking-scheme"
  | "teacher"
  | "starter"
  | "ai-generated";

export interface SourceCitation {
  kind: ContentSource;
  documentTitle?: string;
  chapter?: string;
  page?: string;
  academicYear?: string;
  /** present for AI-generated practice; absent for official content */
  note?: string;
}

export interface FormulaCard {
  id: string;
  name: string;
  expression: string;
  meaning: string;
  /** what each symbol represents */
  symbols: { symbol: string; meaning: string; unit?: string }[];
  units?: string;
  whenToUse: string;
  example?: string;
  steps?: string[];
  commonMistakes?: string[];
  source?: SourceCitation;
}

export type LessonSectionKind =
  | "concept"
  | "why"
  | "real-life"
  | "visual"
  | "solved-example"
  | "formula"
  | "practice"
  | "board"
  | "recall";

export interface LessonSection {
  kind: LessonSectionKind;
  title: string;
  body: string; // simple language; may contain light markdown
  /** for 'visual': description + optional SVG/diagram reference */
  diagramRef?: string;
}

export interface Lesson {
  id: string;
  topicId: string;
  title: LocalizedText;
  /** extremely simple explanation */
  simpleExplanation: string;
  /** teaching-language overrides */
  explanations?: Partial<Record<Lang, string>>;
  whyNeeded?: string;
  realLifeExample?: string;
  visualExplanation?: string;
  /** original textbook terminology preserved */
  keyTerms?: { term: string; meaning: string; transliteration?: string; pronunciation?: string; example?: string }[];
  sections: LessonSection[];
  formulas: FormulaCard[];
  solvedExamples: { problem: string; steps: string[]; answer: string }[];
  easyPractice: Question[];
  boardQuestions: Question[];
  previousYearQuestions: Question[];
  shortTest: Question[];
  memoryTips?: string[];
  commonMistakes?: string[];
  estimatedMinutes?: number;
  difficulty: "easy" | "medium" | "hard";
  source: SourceCitation;
  /** voice/audio text alternative */
  audioText?: string;
}

export type QuestionType =
  | "mcq"
  | "true-false"
  | "fill-blank"
  | "match"
  | "short"
  | "long"
  | "numerical"
  | "diagram-label"
  | "timeline"
  | "letter"
  | "essay"
  | "difference"
  | "definition";

export type QuestionSourceKind = ContentSource;

export interface Question {
  id: string;
  subjectId: SubjectCode;
  chapterId?: string;
  topicId?: string;
  topic?: string;
  text: string;
  type: QuestionType;
  marks: number;
  options?: string[];
  correctIndex?: number;
  answer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
  /** provenance so official vs AI-generated is always clear */
  source: QuestionSourceKind;
  /** for previous-year questions: actual year + source paper */
  year?: string;
  sourcePaper?: string;
  page?: string;
  /** never claim guaranteed; this is a practice recommendation */
  recommendedFor?: string;
}

// ---------------- Student profile & planning ----------------

export type ExamType = "Telangana SSC Class 10" | string;

export interface DiagnosticResult {
  subjectId: SubjectCode | "foundation-math" | "foundation-english" | "foundation-telugu";
  score: number; // 0..100
  total: number;
  correct: number;
  weakTopics: string[];
  takenAt: string;
}

export interface StudentProfile {
  id: string;
  name?: string;
  exam: ExamType;
  daysRemaining: number;
  examDate?: string;
  subjects: SubjectCode[];
  bestLanguage: Lang;
  interfaceLang: Lang;
  teachingLang: Lang;
  studyLang: Lang;
  dailyMinutes: number; // default 120
  difficultSubjects: SubjectCode[];
  studiedChapters: string[]; // chapter ids already studied
  diagnostics: DiagnosticResult[];
  /** per-subject current level 0..100 estimated from diagnostics */
  levels: Partial<Record<SubjectCode, number>>;
  consentGiven: boolean;
  isGuest: boolean;
  createdAt: string;
}

export type StageId = 1 | 2 | 3 | 4;

export interface StudyBlock {
  id: string;
  kind:
    | "recall"
    | "learn"
    | "examples"
    | "practice"
    | "break"
    | "subject-practice"
    | "quiz"
    | "review"
    | "revision"
    | "mock"
    | "catch-up"
    | "rest";
  title: string;
  minutes: number;
  subjectId?: SubjectCode;
  chapterId?: string;
  topic?: string;
  objectives?: string[];
  done?: boolean;
}

export interface StudyDay {
  day: number; // 1..60
  date?: string;
  stage: StageId;
  theme: string;
  blocks: StudyBlock[];
  totalMinutes: number;
  /** status for catch-up logic */
  status: "upcoming" | "today" | "completed" | "missed" | "partial";
  notes?: string;
}

export interface StudyPlan {
  generatedAt: string;
  startDate: string;
  examDate?: string;
  days: StudyDay[];
  dailyMinutes: number;
  structure: { kind: StudyBlock["kind"]; minutes: number; title: string }[]; // adjustable template
  personalizationNotes: string[];
  /** honest disclaimers */
  disclaimers: string[];
}

// ---------------- Spaced repetition / mistakes ----------------

export type CardKind =
  | "formula"
  | "vocabulary"
  | "definition"
  | "qa"
  | "fill-blank"
  | "match"
  | "mcq"
  | "true-false"
  | "diagram-label"
  | "timeline";

export interface Flashcard {
  id: string;
  kind: CardKind;
  subjectId?: SubjectCode;
  chapterId?: string;
  front: string;
  back: string;
  /** optional image/diagram reference */
  imageRef?: string;
  // SM-2 fields
  ease: number; // default 2.5
  interval: number; // days
  repetitions: number;
  dueAt: string; // ISO date
  lastReviewedAt?: string;
  /** tracks retention measured days after learning */
  retainedAfterDays?: number;
  source?: SourceCitation;
}

export interface Mistake {
  id: string;
  questionId?: string;
  question: string;
  subjectId?: SubjectCode;
  chapterId?: string;
  topic?: string;
  /** the student's incorrect response */
  yourAnswer: string;
  correctAnswer: string;
  explanation: string;
  concept: string;
  recommendedLesson?: string; // lesson id
  scheduledReviewAt: string; // ISO date
  timesSeen: number;
  timesCorrected: number;
  createdAt: string;
  lastSeenAt: string;
}

// ---------------- Uploaded documents ----------------

export type DocKind =
  | "syllabus"
  | "textbook"
  | "workbook"
  | "notebook"
  | "previous-paper"
  | "answer-key"
  | "marking-scheme"
  | "model-paper"
  | "diagram"
  | "other";

export type DocStatus = "uploaded" | "processing" | "processed" | "needs-review" | "failed";

export interface DocChunk {
  id: string;
  documentId: string;
  text: string;
  page?: string;
  chapter?: string;
  academicYear?: string;
  /** keywords for the inverted index */
  keywords: string[];
  /** deterministic local embedding (see lib/ai/embeddings.ts) */
  embedding?: number[];
}

export interface UploadedDocument {
  id: string;
  title: string;
  kind: DocKind;
  academicYear: string;
  board: Board;
  subjectId?: SubjectCode;
  chapter?: string;
  language: Lang | string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath?: string;
  storageUrl?: string;
  status: DocStatus;
  /** honesty about extraction quality */
  extractionNote?: string;
  extractedText?: string;
  chunks: DocChunk[];
  /** for previous papers */
  paperYear?: string;
  examName?: string;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
  /** set when admin has reviewed AI-extracted info */
  reviewedByAdmin?: boolean;
  /** show this subject-assigned material in the student course reader */
  courseVisible?: boolean;
}

// ---------------- Official course reading material ----------------

/** One readable page/section taken directly from an uploaded document. */
export interface OfficialSection {
  documentId: string;
  documentTitle: string;
  page?: string;
  text: string;
}

export interface OfficialDocumentSummary {
  id: string;
  title: string;
  kind: DocKind;
  language: string;
  pageCount: number;
  charCount: number;
  updatedAt: string;
}

export interface OfficialChapterSummary {
  id: string;
  subjectId: SubjectCode;
  number: number;
  title: string;
  /** links this upload to a built-in chapter when the titles match */
  starterChapterId?: string;
  documentCount: number;
  sectionCount: number;
  charCount: number;
  preview: string;
  updatedAt: string;
}

export interface OfficialChapter extends OfficialChapterSummary {
  documents: OfficialDocumentSummary[];
  sections: OfficialSection[];
  /** true when the reader was capped to keep the page fast */
  truncated: boolean;
  note?: string;
}

// ---------------- Previous-year paper analysis ----------------

export interface PYQAnalysis {
  generatedAt: string;
  papersAnalyzed: { documentId: string; title: string; year?: string; subjectId?: SubjectCode }[];
  totalQuestions: number;
  bySubject: Record<string, number>;
  byChapter: Record<string, number>;
  byType: Record<string, number>;
  byYear: Record<string, number>;
  /** repeated questions with actual year + source paper */
  repeatedQuestions: { normalizedText: string; occurrences: { year?: string; sourcePaper?: string; marks?: number }[]; text: string }[];
  frequentTopics: { topic: string; chapter?: string; count: number }[];
  frequentChapters: { chapter: string; count: number }[];
  importantDiagrams: { name: string; count: number; sources: string[] }[];
  importantFormulas: { name: string; count: number }[];
  /** official weightage is separate from historical frequency */
  officialWeightage: { subjectId?: SubjectCode; marks: number; source: string }[] | null;
  teacherImportantQuestions: Question[];
  aiRecommendations: { text: string; reason: string }[];
  /** explicitly no guarantee */
  disclaimers: string[];
  /** topics lacking evidence */
  insufficientEvidence: string[];
}

// ---------------- Assessment results ----------------

export interface AssessmentResult {
  id: string;
  kind: "diagnostic" | "daily" | "topic" | "chapter" | "subject" | "weekly" | "pyq" | "mock" | "final";
  subjectId?: SubjectCode;
  chapterId?: string;
  topic?: string;
  title: string;
  takenAt: string;
  durationMinutes?: number;
  timed?: boolean;
  totalMarks: number;
  obtainedMarks: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  perQuestion: {
    questionId: string;
    yourAnswer?: string;
    correctAnswer: string;
    correct: boolean;
    unanswered: boolean;
    marks: number;
    obtained: number;
    topic?: string;
    explanation: string;
  }[];
  topicPerformance: Record<string, { correct: number; total: number }>;
  weakAreas: string[];
  recommendedRevision: string[];
}

// ---------------- Answer-writing trainer ----------------

export interface AnswerFeedback {
  accuracy: number; // 0..100 estimate
  completeness: number;
  keywordsPresent: string[];
  keywordsMissing: string[];
  structureScore: number;
  grammarScore: number;
  missingPoints: string[];
  suggestions: string[];
  improvedAnswer?: string;
  /** always shown */
  disclaimer: string;
  /** educational estimate vs official */
  officialMarks?: number;
  estimatedMarksRange?: [number, number];
}

// ---------------- Accounts ----------------

export type Role = "student" | "admin";

export interface User {
  id: string;
  name: string;
  email?: string;
  role: Role;
  createdAt: string;
  consentGivenAt?: string;
  /** scrypt hash + salt; never returned to client */
  passwordHash?: string;
  passwordSalt?: string;
}
