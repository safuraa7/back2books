import { NextRequest, NextResponse } from "next/server";
import {
  registerUser, loginUser, createSession, destroySession, getSessionUser,
  deleteUserData, exportUserData, sanitizeUser,
  SESSION_COOKIE_NAME, sessionCookieOptions, adminSessionCookieOptions,
} from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

function clearCookie(out: NextResponse) {
  out.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return out;
}

export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action");
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (action === "me" || action === "session") {
    const user = await getSessionUser(token);
    return NextResponse.json(
      { authenticated: !!user, user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null, isAdmin: user?.role === "admin" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  if (action === "export") {
    const user = await getSessionUser(token);
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    return NextResponse.json(await exportUserData(user.id));
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  const body = await req.json().catch(() => ({}));
  const action = body.action;

  if (["register", "login", "admin-login"].includes(action)) {
    if (!rateLimit("auth:" + ip, 10, 60_000).ok) return NextResponse.json({ error: "Too many attempts. Slow down." }, { status: 429 });
  }

  if (action === "register") {
    const r = await registerUser({ name: body.name, email: body.email, password: body.password, consentGiven: !!body.consentGiven });
    if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
    const session = await createSession(r.user!.id);
    const out = NextResponse.json({ ok: true, user: sanitizeUser(r.user!) });
    out.cookies.set(SESSION_COOKIE_NAME, session.token, sessionCookieOptions());
    return out;
  }

  if (action === "login" || action === "admin-login") {
    const r = await loginUser(body.email ?? "", body.password ?? "");
    if (r.error || !r.user) return NextResponse.json({ error: r.error ?? "Invalid email or password." }, { status: 401 });
    if (action === "admin-login" && r.user.role !== "admin") {
      return NextResponse.json({ error: "This account does not have administrator access." }, { status: 403 });
    }
    const admin = r.user.role === "admin";
    const session = await createSession(r.user.id, admin ? 7 * 24 * 60 * 60 * 1000 : undefined);
    const out = NextResponse.json({ ok: true, user: sanitizeUser(r.user) });
    out.cookies.set(SESSION_COOKIE_NAME, session.token, admin ? adminSessionCookieOptions() : sessionCookieOptions());
    return out;
  }

  if (action === "logout") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) await destroySession(token);
    return clearCookie(NextResponse.json({ ok: true }));
  }

  if (action === "delete") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const user = await getSessionUser(token);
    if (user) await deleteUserData(user.id);
    if (token) await destroySession(token);
    return clearCookie(NextResponse.json({ ok: true }));
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
