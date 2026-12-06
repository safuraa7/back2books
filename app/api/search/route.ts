import { NextRequest, NextResponse } from "next/server";
import { searchAll } from "@/lib/search";
import { getStore } from "@/lib/store";
import { rateLimit } from "@/lib/ratelimit";
import type { UploadedDocument } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("search:" + ip, 120, 60_000).ok) return NextResponse.json({ results: [], error: "Rate limit" }, { status: 429 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const academicYear = req.nextUrl.searchParams.get("academicYear") ?? undefined;
  const documents = await getStore().read<UploadedDocument>("documents");
  const results = searchAll(q, { documents, academicYear });
  return NextResponse.json({ results });
}
