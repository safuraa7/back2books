import { NextRequest, NextResponse } from "next/server";
import { countAdmins, createAdmin, createSession, safeEqual, SESSION_COOKIE_NAME, adminSessionCookieOptions, sanitizeUser } from "@/lib/auth";
import { hasAdminSetupKey, localBootstrapAllowed } from "@/lib/admin-guard";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

async function status(req: NextRequest) {
  const admins = await countAdmins();
  const keyConfigured = hasAdminSetupKey();
  return {
    hasAdmin: admins > 0,
    adminCount: admins,
    setupAvailable: admins === 0 && (keyConfigured || localBootstrapAllowed(req)),
    requiresKey: !keyConfigured && admins === 0 ? !localBootstrapAllowed(req) : keyConfigured,
    keyConfigured,
    localBootstrap: admins === 0 && !keyConfigured && localBootstrapAllowed(req),
  };
}

export async function GET(req: NextRequest) {
  return NextResponse.json(await status(req), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("admin-setup:" + ip, 5, 60_000).ok) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
  }

  if ((await countAdmins()) > 0) {
    return NextResponse.json({ error: "An administrator already exists. Please sign in." }, { status: 409 });
  }

  const body = await req.json().catch(() => ({}));
  const keyConfigured = hasAdminSetupKey();
  if (keyConfigured) {
    const supplied = typeof body.setupKey === "string" ? body.setupKey : "";
    if (!supplied || !safeEqual(supplied, process.env.ADMIN_SETUP_KEY as string)) {
      return NextResponse.json({ error: "Invalid setup key." }, { status: 403 });
    }
  } else if (!localBootstrapAllowed(req)) {
    return NextResponse.json(
      { error: "ADMIN_SETUP_KEY is not configured on the server. Set it in your environment (and redeploy) before creating the first administrator." },
      { status: 503 },
    );
  }

  const r = await createAdmin({ name: body.name ?? "", email: body.email ?? "", password: body.password ?? "" });
  if (r.error || !r.user) return NextResponse.json({ error: r.error ?? "Could not create administrator." }, { status: 400 });

  const session = await createSession(r.user.id, 7 * 24 * 60 * 60 * 1000);
  const out = NextResponse.json({ ok: true, user: sanitizeUser(r.user), message: "Administrator created." });
  out.cookies.set(SESSION_COOKIE_NAME, session.token, adminSessionCookieOptions());
  return out;
}
