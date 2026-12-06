import { NextRequest, NextResponse } from "next/server";
import { getStore, newId } from "@/lib/store";
import { isAdmin, SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

const COLLECTIONS = new Set(["chapters-extra", "lessons-extra", "questions-extra", "academic-years", "exam-info", "languages", "subjects-extra", "diagrams-extra", "videos-extra", "audio-extra"]);

async function requireAdmin(req: NextRequest): Promise<boolean> {
  if (process.env.ADMIN_SETUP_KEY && req.headers.get("x-admin-key") === process.env.ADMIN_SETUP_KEY) return true;
  return isAdmin(req.cookies.get(SESSION_COOKIE_NAME)?.value);
}

export async function GET(req: NextRequest) {
  const collection = req.nextUrl.searchParams.get("collection") ?? "";
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const items = await getStore().read(collection);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Admin required" }, { status: 403 });
  const { collection, item } = await req.json();
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const store = getStore();
  const withId = { id: item?.id ?? newId("c-"), ...item };
  // upsert
  const items = await store.read<{ id: string }>(collection);
  const idx = items.findIndex((x) => x.id === withId.id);
  if (idx >= 0) items[idx] = { ...items[idx], ...withId }; else items.push(withId);
  await store.write(collection, items);
  return NextResponse.json({ item: withId });
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Admin required" }, { status: 403 });
  const { collection, id } = await req.json();
  if (!COLLECTIONS.has(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const removed = await getStore().remove(collection, id);
  return NextResponse.json({ removed });
}


