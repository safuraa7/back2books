import { NextRequest, NextResponse } from "next/server";
import { getStore, newId } from "@/lib/store";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const COLLECTIONS = new Set(["chapters-extra", "lessons-extra", "questions-extra", "academic-years", "exam-info", "languages", "subjects-extra", "diagrams-extra", "videos-extra", "audio-extra"]);

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const collection = req.nextUrl.searchParams.get("collection") ?? "";
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const items = await getStore().read(collection);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { collection, item } = await req.json().catch(() => ({}));
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const store = getStore();
  const withId = { id: item?.id ?? newId("c-"), ...item, updatedBy: auth.user.id, updatedAt: new Date().toISOString() };
  const items = await store.read<{ id: string }>(collection);
  const idx = items.findIndex((x) => x.id === withId.id);
  if (idx >= 0) items[idx] = { ...items[idx], ...withId }; else items.push(withId);
  await store.write(collection, items);
  return NextResponse.json({ item: withId });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { collection, id } = await req.json().catch(() => ({}));
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const removed = await getStore().remove(collection, id);
  return NextResponse.json({ removed });
}
