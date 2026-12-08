// Bridges administrator uploads into the student course reader.
//
// Before this module existed, uploaded textbooks were indexed only for the AI
// teacher. The course pages read the built-in starter catalogue, so a student
// could never see the uploaded chapter. This module turns processed,
// subject-assigned uploads into readable course material with page citations.
//
// It never rewrites or "improves" textbook text. What the student reads is the
// extracted text from the administrator's original file.
//
// SERVER-ONLY: it reads the configured Store.

import { chaptersFor } from "./courses";
import { getStore } from "./store";
import type {
  Chapter,
  DocChunk,
  DocKind,
  OfficialChapter,
  OfficialChapterSummary,
  OfficialDocumentSummary,
  OfficialSection,
  SubjectCode,
  UploadedDocument,
} from "./types";

const COURSE_READING_KINDS = new Set<DocKind>(["textbook", "workbook", "syllabus", "notebook"]);
const MAX_CHAPTER_CHARS = 150_000;

const TITLE_STOP_WORDS = new Set([
  "chapter", "unit", "lesson", "part", "section", "the", "and", "of", "for", "with",
  "class", "textbook", "book", "reader", "new", "volume", "term",
]);

interface Group {
  key: string;
  title: string;
  starter?: Chapter;
  docs: UploadedDocument[];
}

export function isCourseReadingKind(kind: DocKind): boolean {
  return COURSE_READING_KINDS.has(kind);
}

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u0c00-\u0c7f\u0900-\u097f\u0600-\u06ff]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleTokens(value: string): string[] {
  return normalise(value)
    .split(" ")
    .filter((t) => t.length > 1 && !TITLE_STOP_WORDS.has(t));
}

function slug(value: string): string {
  const s = normalise(value).replace(/\s+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "");
  return s || "upload";
}

function shortHash(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 6);
}

/** Find a built-in chapter whose title clearly matches the upload metadata. */
function matchStarterChapter(doc: UploadedDocument, chapters: Chapter[]): Chapter | undefined {
  const values = [doc.chapter, doc.title].filter((v): v is string => !!v && v.trim().length > 0);
  for (const chapter of chapters) {
    const chapterTitle = chapter.title.en;
    const chapterNorm = normalise(chapterTitle);
    const chapterTokens = titleTokens(chapterTitle);
    if (!chapterNorm || chapterTokens.length === 0) continue;

    for (const value of values) {
      const valueNorm = normalise(value);
      if (!valueNorm) continue;
      if (valueNorm === chapterNorm) return chapter;
      if (valueNorm.includes(chapterNorm) || chapterNorm.includes(valueNorm)) return chapter;

      const valueTokens = new Set(titleTokens(value));
      const overlap = chapterTokens.filter((t) => valueTokens.has(t)).length;
      if (overlap >= 2 && overlap >= Math.ceil(chapterTokens.length * 0.6)) return chapter;
    }
  }
  return undefined;
}

function groupDocs(subjectId: SubjectCode, docs: UploadedDocument[]): Group[] {
  const chapters = chaptersFor(subjectId);
  const groups = new Map<string, Group>();

  for (const doc of docs) {
    if (doc.status !== "processed") continue;
    if (doc.subjectId !== subjectId) continue;
    if (!isCourseReadingKind(doc.kind)) continue;
    if (doc.courseVisible === false) continue;
    if (!doc.extractedText?.trim() && !doc.chunks?.some((c) => c.text?.trim())) continue;

    const starter = matchStarterChapter(doc, chapters);
    const key = starter
      ? `starter:${starter.id}`
      : doc.chapter?.trim()
        ? `chapter:${normalise(doc.chapter)}`
        : `doc:${doc.id}`;

    const existing = groups.get(key);
    if (existing) {
      existing.docs.push(doc);
    } else {
      groups.set(key, {
        key,
        title: starter?.title.en ?? doc.chapter?.trim() ?? doc.title,
        starter,
        docs: [doc],
      });
    }
  }

  return [...groups.values()].sort((a, b) => {
    if (a.starter && b.starter) return a.starter.number - b.starter.number;
    if (a.starter) return -1;
    if (b.starter) return 1;
    return a.title.localeCompare(b.title);
  });
}

/** Re-join overlapping chunks without repeating the 150-character overlap. */
function joinChunks(parts: string[]): string {
  let out = "";
  for (const raw of parts) {
    const text = raw.trim();
    if (!text) continue;
    if (!out) { out = text; continue; }
    let overlap = 0;
    const max = Math.min(220, out.length, text.length);
    for (let n = max; n >= 24; n--) {
      if (out.slice(-n) === text.slice(0, n)) { overlap = n; break; }
    }
    out += overlap ? text.slice(overlap) : "\n\n" + text;
  }
  return out.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function sectionsForDoc(doc: UploadedDocument): OfficialSection[] {
  const chunks = (doc.chunks ?? []).filter((c) => c.text?.trim().length > 20);
  const base = { documentId: doc.id, documentTitle: doc.title };

  if (chunks.length > 0) {
    const pageOrder: string[] = [];
    const pageChunks = new Map<string, DocChunk[]>();
    for (const chunk of chunks) {
      const key = chunk.page?.trim() || "";
      if (!pageChunks.has(key)) { pageChunks.set(key, []); pageOrder.push(key); }
      pageChunks.get(key)!.push(chunk);
    }

    const sections: OfficialSection[] = [];
    for (const page of pageOrder) {
      const texts = pageChunks.get(page)!.map((c) => c.text);
      // Plain-text uploads have no page numbers; keep those sections smaller.
      if (!page && texts.length > 4) {
        for (let i = 0; i < texts.length; i += 4) {
          const text = joinChunks(texts.slice(i, i + 4));
          if (text) sections.push({ ...base, text });
        }
      } else {
        const text = joinChunks(texts);
        if (text) sections.push({ ...base, page: page || undefined, text });
      }
    }
    return sections;
  }

  const text = (doc.extractedText ?? "").trim();
  if (!text) return [];
  const blocks: string[] = [];
  let rest = text;
  while (rest.length > 5_000) {
    let cut = rest.lastIndexOf(". ", 5_000);
    if (cut < 2_500) cut = rest.lastIndexOf(" ", 5_000);
    if (cut < 1_000) cut = 5_000;
    blocks.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) blocks.push(rest);
  return blocks.map((block, index) => ({
    ...base,
    page: `section ${index + 1}`,
    text: block,
  }));
}

function buildChapter(subjectId: SubjectCode, group: Group, number: number): OfficialChapter | null {
  const allSections = group.docs.flatMap(sectionsForDoc).filter((s) => s.text.trim());
  if (allSections.length === 0) return null;

  const sections: OfficialSection[] = [];
  let used = 0;
  let truncated = false;
  for (const section of allSections) {
    if (used >= MAX_CHAPTER_CHARS) { truncated = true; break; }
    const remaining = MAX_CHAPTER_CHARS - used;
    if (section.text.length > remaining) {
      sections.push({ ...section, text: section.text.slice(0, remaining).trim() });
      truncated = true;
      used = MAX_CHAPTER_CHARS;
      break;
    }
    sections.push(section);
    used += section.text.length;
  }

  const documents: OfficialDocumentSummary[] = group.docs.map((doc) => ({
    id: doc.id,
    title: doc.title,
    kind: doc.kind,
    language: doc.language,
    pageCount: new Set((doc.chunks ?? []).map((c) => c.page).filter(Boolean)).size,
    charCount: doc.extractedText?.length ?? doc.chunks.reduce((n, c) => n + c.text.length, 0),
    updatedAt: doc.updatedAt,
  }));

  const starterId = group.starter?.id;
  const id = starterId
    ? `official-${starterId}`
    : `official-${slug(group.title)}-${shortHash(group.key)}`;
  const updatedAt = group.docs.map((d) => d.updatedAt).sort().at(-1) ?? new Date().toISOString();
  const preview = allSections[0]?.text.replace(/\s+/g, " ").slice(0, 280) ?? "";

  return {
    id,
    subjectId,
    number,
    title: group.title,
    starterChapterId: starterId,
    documentCount: documents.length,
    sectionCount: sections.length,
    charCount: allSections.reduce((n, s) => n + s.text.length, 0),
    preview,
    updatedAt,
    documents,
    sections,
    truncated,
    note: truncated
      ? `Showing the first ${MAX_CHAPTER_CHARS.toLocaleString()} characters to keep the page fast. Open the original document or ask the AI teacher about later pages.`
      : undefined,
  };
}

async function loadGroups(subjectId: SubjectCode): Promise<{ groups: Group[]; chapters: Chapter[] }> {
  const docs = await getStore().read<UploadedDocument>("documents");
  return { groups: groupDocs(subjectId, docs), chapters: chaptersFor(subjectId) };
}

export async function getOfficialChapterSummaries(subjectId: SubjectCode): Promise<OfficialChapterSummary[]> {
  const { groups, chapters } = await loadGroups(subjectId);
  const summaries: OfficialChapterSummary[] = [];
  let extraNumber = chapters.length;
  for (const group of groups) {
    const number = group.starter?.number ?? ++extraNumber;
    const chapter = buildChapter(subjectId, group, number);
    if (!chapter) continue;
    summaries.push({
      id: chapter.id,
      subjectId: chapter.subjectId,
      number: chapter.number,
      title: chapter.title,
      starterChapterId: chapter.starterChapterId,
      documentCount: chapter.documentCount,
      sectionCount: chapter.sectionCount,
      charCount: chapter.charCount,
      preview: chapter.preview,
      updatedAt: chapter.updatedAt,
    });
  }
  return summaries;
}

export async function getOfficialChapter(subjectId: SubjectCode, chapterId: string): Promise<OfficialChapter | null> {
  const { groups, chapters } = await loadGroups(subjectId);
  let extraNumber = chapters.length;
  for (const group of groups) {
    const number = group.starter?.number ?? ++extraNumber;
    const chapter = buildChapter(subjectId, group, number);
    if (chapter?.id === chapterId) return chapter;
  }
  return null;
}

/** Official material attached to a built-in chapter, if an upload matched it. */
export async function getOfficialForStarterChapter(subjectId: SubjectCode, starterChapterId: string): Promise<OfficialChapter | null> {
  const { groups, chapters } = await loadGroups(subjectId);
  const group = groups.find((g) => g.starter?.id === starterChapterId);
  if (!group) return null;
  const starter = chapters.find((c) => c.id === starterChapterId);
  return buildChapter(subjectId, group, starter?.number ?? 0);
}
