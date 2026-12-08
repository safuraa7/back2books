"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Badge, Card } from "./ui";
import { markChapterComplete, track } from "@/lib/progress";
import type { OfficialChapter } from "@/lib/types";

/**
 * Reader for text extracted from an administrator's upload. The text is shown
 * as-is, with its document and page citation, so students can tell official
 * uploaded material apart from the built-in starter lessons.
 */
export function OfficialMaterial({ chapter, compact = false }: { chapter: OfficialChapter; compact?: boolean }) {
  const pageCount = useMemo(
    () => new Set(chapter.sections.map((s) => s.page).filter(Boolean)).size || chapter.sections.length,
    [chapter.sections],
  );
  const sourceNames = [...new Set(chapter.sections.map((s) => s.documentTitle))];
  const completeId = chapter.starterChapterId ?? chapter.id;

  return (
    <section aria-labelledby={`official-${chapter.id}`} className="space-y-4">
      <Card className="border-green-200 bg-green-50/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Official material · uploaded by your administrator</p>
            <h2 id={`official-${chapter.id}`} className="mt-1 text-2xl font-bold text-green-950">
              {chapter.number ? `${chapter.number}. ` : ""}{chapter.title}
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-green-900">
              This is the exact text extracted from the uploaded file. It is not rewritten by the starter lessons or invented by AI. Read it with the page numbers shown.
            </p>
          </div>
          <Badge tone="green">official upload</Badge>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <Badge tone="green">{chapter.documentCount} document{chapter.documentCount === 1 ? "" : "s"}</Badge>
          <Badge tone="blue">{pageCount} page{pageCount === 1 ? "" : "s"} / sections</Badge>
          <Badge tone="slate">{chapter.charCount.toLocaleString()} characters</Badge>
          {chapter.truncated && <Badge tone="amber">first part shown</Badge>}
        </div>

        <p className="mt-3 text-xs text-green-800">
          <span className="font-semibold">Source:</span> {sourceNames.join(", ")}
          {chapter.documents[0]?.language ? ` · language: ${chapter.documents[0].language}` : ""}
          {" · "}uploaded {new Date(chapter.updatedAt).toLocaleDateString()}
        </p>
        {chapter.note && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{chapter.note}</p>}
      </Card>

      <div className="space-y-3">
        {chapter.sections.map((section, index) => (
          <details
            key={`${section.documentId}-${section.page ?? "s"}-${index}`}
            open={index === 0}
            className="group rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden className="text-green-700">▸</span>
                <span className="truncate">{section.documentTitle}</span>
                {section.page && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">page {section.page}</span>}
              </span>
              <span className="text-xs font-normal text-slate-500">{section.text.length.toLocaleString()} characters</span>
            </summary>
            <div className="border-t border-slate-100 px-4 py-4">
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-800" dir="auto">
                {section.text}
              </p>
              <p className="mt-4 text-xs text-slate-500">
                Source: {section.documentTitle}{section.page ? ` · p. ${section.page}` : ""} · uploaded material, not starter content.
              </p>
            </div>
          </details>
        ))}
      </div>

      {!compact && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Finished this official chapter?</p>
            <p className="text-sm text-slate-500">Mark it complete, then test yourself or ask the AI teacher to explain a page.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              href={`/teacher?subject=${chapter.subjectId}&chapter=${encodeURIComponent(chapter.title)}`}
            >
              Ask the AI teacher →
            </Link>
            <Link
              className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200"
              href={`/tests?subject=${chapter.subjectId}`}
            >
              Take a quiz →
            </Link>
            <button
              type="button"
              className="rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
              onClick={() => {
                markChapterComplete(completeId);
                track("official-chapter-complete", { chapterId: completeId, subjectId: chapter.subjectId });
              }}
            >
              Mark chapter complete ✓
            </button>
          </div>
        </Card>
      )}
    </section>
  );
}
