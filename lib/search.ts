// Unified search across chapters, concepts, questions, formulas, definitions,
// uploaded documents. Returns ranked results with source.

import { SUBJECTS, seedFoundationMaths } from "./content";
import { retrieve, tokenizeText } from "./ai/retrieve";
import type { UploadedDocument } from "./types";

export interface SearchResult {
  id: string; kind: string; title: string; snippet?: string; href: string; source?: string; score: number;
}

export function searchAll(query: string, opts: { documents?: UploadedDocument[]; academicYear?: string } = {}): SearchResult[] {
  const q = query.trim();
  if (!q) return [];
  const results: SearchResult[] = [];
  const qTokens = tokenizeText(q);
  const match = (text: string) => { const tt = tokenizeText(text); let s = 0; for (const t of qTokens) { if (tt.includes(t)) s += 2; else if (tt.some((x) => x.includes(t))) s += 0.5; } return s; };

  for (const subj of SUBJECTS) {
    const score = match(subj.name.en + " " + subj.description.en + " " + (subj.nativeName ?? ""));
    if (score > 0) results.push({ id: subj.id, kind: "subject", title: subj.name.en, snippet: subj.description.en, href: `/subjects/${subj.id}`, score });
  }

  for (const ch of seedFoundationMaths()) {
    const score = match(ch.title.en + " " + ch.topics.map((t) => t.title.en).join(" "));
    if (score > 0) results.push({ id: ch.id, kind: "chapter", title: ch.title.en, href: `/learn/maths/${ch.id}`, source: "Foundation", score });
    for (const t of ch.topics) for (const l of t.lessons) {
      const s2 = match(l.title.en + " " + l.simpleExplanation + " " + (l.keyTerms ?? []).map((k) => k.term + " " + k.meaning).join(" "));
      if (s2 > 0) results.push({ id: l.id, kind: "lesson", title: l.title.en, snippet: l.simpleExplanation.slice(0, 140), href: `/learn/maths/${ch.id}`, score: s2 });
    }
  }

  for (const ch of seedFoundationMaths()) for (const t of ch.topics) for (const l of t.lessons) {
    for (const qsn of [...l.easyPractice, ...l.boardQuestions, ...l.previousYearQuestions, ...l.shortTest]) {
      const score = match(qsn.text + " " + qsn.answer);
      if (score > 0) results.push({ id: qsn.id, kind: "question", title: qsn.text.slice(0, 100), snippet: qsn.answer, href: `/learn/maths/${ch.id}`, score });
    }
  }

  if (opts.documents?.length) {
    const chunks = opts.documents.filter((d) => !opts.academicYear || d.academicYear === opts.academicYear).flatMap((d) => d.chunks);
    const retrieved = retrieve(q, [{ chunks, docs: opts.documents, academicYear: opts.academicYear }], { topK: 6 });
    for (const r of retrieved) results.push({ id: Math.random().toString(36).slice(2), kind: "document", title: r.citation.documentTitle ?? "Document", snippet: r.text.slice(0, 160), source: r.citation.documentTitle, href: `/admin`, score: r.score + 1 });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 30);
}
