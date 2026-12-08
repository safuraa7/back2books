// Student camera/upload processing. Extracts text for the AI teacher without
// writing into the official admin library. Nothing is persisted here: the
// student's original stays in their browser preview, and only extracted text
// is returned. Official textbooks are uploaded by an administrator through
// /api/documents, which is authenticated and audited.

import { NextRequest, NextResponse } from "next/server";
import { validateUpload, extractDocumentText } from "@/lib/docs";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!rateLimit("student-upload:" + ip, 8, 60_000).ok) {
    return NextResponse.json({ error: "Too many uploads. Wait a minute and try again." }, { status: 429 });
  }

  let form: FormData;
  try { form = await req.formData(); }
  catch { return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 }); }

  const file = form.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });

  const name = (file.name || "upload").toString();
  const mimeType = (file.type || "application/octet-stream").toString();
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateUpload(name, mimeType, buf.length);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const langs = (form.get("ocrLangs")?.toString() || "eng").split("+").filter(Boolean).slice(0, 3);
  try {
    const extracted = await extractDocumentText({ name, mimeType, data: buf, langs });
    const text = extracted.text ?? "";
    return NextResponse.json({
      text,
      pages: extracted.pages,
      chars: text.length,
      note: extracted.note ?? (text.trim().length < 40
        ? "Little or no text could be extracted. Try a clearer photo or a text-based PDF."
        : undefined),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: "Could not read this file: " + (e as Error).message }, { status: 422 });
  }
}
