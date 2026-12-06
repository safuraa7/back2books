import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

async function userId(req: NextRequest): Promise<string | null> {
  const u = await getSessionUser(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  return u?.id ?? null;
}

export async function GET(req: NextRequest) {
  const id = await userId(req);
  if (!id) return NextResponse.json({ progress: null, authenticated: false });
  const items = await getStore().read<{ id: string; userId: string; progress: unknown }>("progress");
  const found = items.find((x) => x.userId === id);
  return NextResponse.json({ progress: found?.progress ?? null, authenticated: true });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("progress:" + ip, 60, 60_000).ok) return NextResponse.json({ error: "Rate limit" }, { status: 429 });
  const id = await userId(req);
  if (!id) return NextResponse.json({ error: "Guest mode: progress kept in your browser. Create an account to sync." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const store = getStore();
  const items = await store.read<{ id: string; userId: string; progress: unknown }>("progress");
  const idx = items.findIndex((x) => x.userId === id);
  const rec = { id: id, userId: id, progress: body.progress, updatedAt: new Date().toISOString() };
  if (idx >= 0) items[idx] = rec; else items.push(rec);
  await store.write("progress", items);
  return NextResponse.json({ ok: true });
}
