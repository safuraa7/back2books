// Server-side admin authorization. Every mutating admin API must call
// requireAdmin(); the session cookie is httpOnly and verified against the
// server-side session store on every request. No secret is ever sent to the
// browser.

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE_NAME, type Session } from "./auth";
import type { User } from "./types";

export async function getAdmin(req: NextRequest): Promise<User | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const user = await getSessionUser(token);
  return user?.role === "admin" ? user : null;
}

export type AdminResult = { ok: true; user: User } | { ok: false; response: NextResponse };

/** Reject cross-site state-changing requests when a browser Origin is present. */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // CLI/server-to-server; still requires a valid session
  try {
    const host = req.headers.get("host");
    return new URL(origin).host === host;
  } catch { return false; }
}

export async function requireAdmin(req: NextRequest): Promise<AdminResult> {
  if (!sameOrigin(req)) {
    return { ok: false, response: NextResponse.json({ error: "Cross-site request rejected." }, { status: 403 }) };
  }
  const user = await getAdmin(req);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator sign-in required.", code: "ADMIN_AUTH_REQUIRED" },
        { status: 401 },
      ),
    };
  }
  return { ok: true, user };
}

export function hasAdminSetupKey(): boolean {
  return !!(process.env.ADMIN_SETUP_KEY && process.env.ADMIN_SETUP_KEY.length > 0);
}

/** Local development convenience: allow first-admin setup without a key on localhost only. */
export function localBootstrapAllowed(req: NextRequest): boolean {
  if (process.env.NODE_ENV === "production") return false;
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}

export type { Session };
