import { NextRequest, NextResponse } from "next/server";
import { countAdmins, createAdmin, createSession, safeEqual, SESSION_COOKIE_NAME, adminSessionCookieOptions, sanitizeUser } from "@/lib/auth";
import { hasAdminSetupKey, localBootstrapAllowed } from "@/lib/admin-guard";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

async function status(req: NextRequest) {
  const admins = await countAdmins();
  const keyConfigured = hasAdminSetupKey();
  const onVercel = !!process.env.VERCEL;
  const metadataReady = !onVercel || !!process.env.DATABASE_URL;
  const filesReady = !onVercel || !!process.env.BLOB_READ_WRITE_TOKEN;
  return {
    hasAdmin: admins > 0,
    adminCount: admins,
    setupAvailable: admins === 0,
    requiresKey: keyConfigured,
    keyConfigured,
    localBootstrap: admins === 0 && !keyConfigured && localBootstrapAllowed(req),
    metadataReady,
    filesReady,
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

  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    return NextResponse.json({
      error: "This deployment cannot save an administrator yet. Add DATABASE_URL (durable metadata) and BLOB_READ_WRITE_TOKEN (file storage) in Vercel → Project → Settings → Environment Variables, then redeploy.",
      code: "NO_DATABASE",
    }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const keyConfigured = hasAdminSetupKey();
  if (keyConfigured) {
    const supplied = typeof body.setupKey === "string" ? body.setupKey : "";
    if (!supplied || !safeEqual(supplied, process.env.ADMIN_SETUP_KEY as string)) {
      return NextResponse.json({ error: "Invalid setup key." }, { status: 403 });
    }
  }
  // When ADMIN_SETUP_KEY is not configured, the first visitor can claim the
  // one-time setup. After this succeeds, countAdmins() > 0 locks the route.
  // The form warns the administrator that setup is open until claimed.

  const r = await createAdmin({ name: body.name ?? "", email: body.email ?? "", password: body.password ?? "" }).catch(() => null);
  if (!r) {
    return NextResponse.json({
      error: "The server could not save the administrator. Check DATABASE_URL and BLOB_READ_WRITE_TOKEN in your hosting environment, then redeploy.",
      code: "STORAGE_UNAVAILABLE",
    }, { status: 503 });
  }
  if (r.error || !r.user) return NextResponse.json({ error: r.error ?? "Could not create administrator." }, { status: 400 });

  const session = await createSession(r.user.id, 7 * 24 * 60 * 60 * 1000);
  const out = NextResponse.json({ ok: true, user: sanitizeUser(r.user), message: "Administrator created." });
  out.cookies.set(SESSION_COOKIE_NAME, session.token, adminSessionCookieOptions());
  return out;
}
