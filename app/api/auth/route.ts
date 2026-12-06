import { NextRequest, NextResponse } from "next/server";
import { registerUser, loginUser, createSession, destroySession, getSessionUser, deleteUserData, exportUserData, SESSION_COOKIE_NAME, sessionCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action");
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (action === "me") { const user = await getSessionUser(token); return NextResponse.json({ user: user?.role === "admin" }); }
  if (action === "export") { const user = await getSessionUser(token); if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 }); return NextResponse.json(await exportUserData(user.id)); }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  const body = await req.json().catch(() => ({}));
  const action = body.action;

  if (action === "register" || action === "login") {
    if (!rateLimit("auth:" + ip, 10, 60_000).ok) return NextResponse.json({ error: "Too many attempts. Slow down." }, { status: 429 });
  }


  if (action === "register") {
    const r = await registerUser({ name: body.name, email: body.email, password: body.password, consentGiven: !!body.consentGiven });
    if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
    const session = await createSession(r.user!.id);
    const out = NextResponse.json({ ok: true, user: r.user });
    out.cookies.set(SESSION_COOKIE_NAME, session.token, sessionCookieOptions());
    return out;
  }
  if (action === "login") {
    const r = await loginUser(body.email ?? "", body.password ?? "");
    if (r.error) return NextResponse.json({ error: r.error }, { status: 401 });
    const session = await createSession(r.user!.id);
    const out = NextResponse.json({ ok: true, user: r.user });
    out.cookies.set(SESSION_COOKIE_NAME, session.token, sessionCookieOptions());
    return out;
  }
  if (action === "logout") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value; if (token) await destroySession(token);
    const out = NextResponse.json({ ok: true }); out.cookies.set(SESSION_COOKIE_NAME, "", { ...sessionCookieOptions(0), maxAge: 0 }); return out;
  }
  if (action === "delete") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value; const user = await getSessionUser(token);
    if (user) await deleteUserData(user.id);
    if (token) await destroySession(token);
    const out = NextResponse.json({ ok: true }); out.cookies.set(SESSION_COOKIE_NAME, "", { maxAge: 0, path: "/" }); return out;
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}




