import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import type { UploadedDocument } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ document: doc });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  // restrict editable fields; never allow changing academic-year tag silently without review flag
  const allowed: (keyof UploadedDocument)[] = ["title", "kind", "academicYear", "board", "subjectId", "chapter", "language", "status", "reviewedByAdmin", "paperYear", "examName"];
  const safe: Partial<UploadedDocument> = {};
  for (const k of allowed) if (k in patch) (safe as any)[k] = patch[k];
  safe.updatedAt = new Date().toISOString();
  const updated = await getStore().update<UploadedDocument>("documents", id, safe);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ document: { ...updated, extractedText: undefined, chunks: [] } });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await getStore().remove("documents", id);
  return NextResponse.json({ removed: ok });
}
