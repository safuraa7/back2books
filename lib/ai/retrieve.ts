// Retrieval-Augmented Generation (RAG) retrieval over the approved content
// library + uploaded documents. Filters by academic year so different syllabus
// versions are never mixed. Returns citations.

import type { DocChunk, SourceCitation, UploadedDocument } from "../types";
import { embedText, cosine } from "./embeddings.ts";

export interface RetrievedChunk {
  text: string;
  score: number;
  /** component scores, useful for honest confidence display */
  lexical?: number;
  vector?: number;
  citation: SourceCitation;
}

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "is", "it", "for", "on", "with", "as", "at", "by", "from", "this", "that", "what", "how", "why", "explain", "tell", "me"]);

export function tokenizeText(s: string): string[] {
  return s.toLowerCase()
    .replace(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F\u0600-\u06FF ]/g, " ")
    .split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

export function keywords(s: string, limit = 12): string[] {
  const counts = new Map<string, number>();
  for (const w of tokenizeText(s)) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([w]) => w);
}

function scoreText(queryTokens: string[], text: string, kws?: string[]): number {
  const textTokens = tokenizeText(text);
  const set = new Set(textTokens);
  let score = 0;
  for (const q of queryTokens) { if (set.has(q)) score += 2; else if (textTokens.some((t) => t.includes(q) || q.includes(t))) score += 0.5; }
  if (kws) for (const k of kws) if (queryTokens.includes(k)) score += 1;
  // normalise slightly by length
  return score / (1 + Math.log10(textTokens.length + 1));
}

// Build an inverted index from documents (simple; Postgres full-text in prod).
export function indexDocuments(docs: UploadedDocument[]): { chunks: DocChunk[]; index: Map<string, Set<string>> } {
  const chunks: DocChunk[] = [];
  const index = new Map<string, Set<string>>();
  for (const d of docs) for (const c of d.chunks) {
    chunks.push(c);
    for (const k of c.keywords) { if (!index.has(k)) index.set(k, new Set()); index.get(k)!.add(c.id); }
  }
  return { chunks, index };
}

const embeddingCache = new Map<string, number[]>();

export function retrieve(
  query: string,
  sources: { chunks: DocChunk[]; docs?: UploadedDocument[]; academicYear?: string }[],
  opts: { academicYear?: string; topK?: number } = {},
): RetrievedChunk[] {
  const queryTokens = tokenizeText(query);
  const queryEmbedding = embedText(query);
  const topK = opts.topK ?? 5;
  const results: RetrievedChunk[] = [];

  for (const src of sources) {
    for (const c of src.chunks) {
      // never mix academic years
      if (opts.academicYear && c.academicYear && c.academicYear !== opts.academicYear) continue;
      const lexical = scoreText(queryTokens, c.text, c.keywords);
      let emb = c.embedding;
      if (!emb) {
        emb = embeddingCache.get(c.id) ?? embedText(c.text);
        embeddingCache.set(c.id, emb);
      }
      const vector = cosine(queryEmbedding, emb);
      // Hybrid: exact/partial words + dense vector similarity. Require at least
      // some lexical overlap OR strong vector similarity to avoid noise.
      if (lexical <= 0 && vector < 0.28) continue;
      const score = lexical + vector * 1.4;
      if (score <= 0) continue;
      const doc = src.docs?.find((d) => d.id === c.documentId);
      results.push({
        text: c.text, score, lexical, vector,
        citation: {
          kind: doc?.kind === "textbook" ? "textbook" : doc?.kind === "syllabus" ? "official-syllabus" : doc?.kind === "answer-key" ? "answer-key" : doc?.kind === "marking-scheme" ? "marking-scheme" : doc?.kind === "previous-paper" ? "previous-paper" : doc?.kind === "workbook" ? "workbook" : doc?.kind === "notebook" ? "notebook" : "teacher",
          documentTitle: doc?.title, chapter: c.chapter ?? doc?.chapter, page: c.page, academicYear: c.academicYear ?? doc?.academicYear,
        },
      });
    }
  }
  return results.sort((a, b) => b.score - a.score).slice(0, topK);
}

// chunk a long text for indexing
export function chunkText(text: string, chunkSize = 1200, overlap = 150): string[] {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length <= chunkSize) return clean ? [clean] : [];
  const chunks: string[] = [];
  let i = 0;
  while (i < clean.length) {
    let end = Math.min(clean.length, i + chunkSize);
    // try to break at paragraph/sentence boundary
    if (end < clean.length) {
      const slice = clean.slice(i, end);
      const lastBreak = Math.max(slice.lastIndexOf("\n\n"), slice.lastIndexOf(". "));
      if (lastBreak > chunkSize * 0.5) end = i + lastBreak + 1;
    }
    chunks.push(clean.slice(i, end).trim());
    i = end - overlap; if (i < 0) i = 0; if (end >= clean.length) break;
  }
  return chunks.filter(Boolean);
}
