import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { readStoredFile } from "@/lib/storage";
import { requireAdmin } from "@/lib/admin-guard";
import type { UploadedDocument } from "@/lib/types";

export const dynamic = "force-dynamic";

function safeDownloadName(name: string): string {
  return (name || "document").replace(/[^\w.\- ]/g, "_").slice(0, 120);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const data = await readStoredFile({ storagePath: doc.storagePath, storageUrl: doc.storageUrl });
  if (!data) return NextResponse.json({ error: "The stored original file is missing. Ask an administrator to upload it again." }, { status: 404 });

  const download = req.nextUrl.searchParams.get("download") === "1";
  const name = safeDownloadName(doc.originalName || doc.title);
  const inline = !download && (doc.mimeType === "application/pdf" || doc.mimeType.startsWith("image/") || doc.mimeType.startsWith("text/"));
  const disposition = `${inline ? "inline" : "attachment"}; filename="${name}"`;

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Disposition": disposition,
      "Content-Length": String(data.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
