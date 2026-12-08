// Accounts + sessions. Guest access is always available (no personal info
// required). Secure: scrypt password hashing, httpOnly session cookies,
// server-side sessions stored in the configured Store (file or PostgreSQL),
// consent, data export + deletion. SERVER-ONLY.

import { scryptSync, randomBytes, timingSafeEqual } from "crypto";
import { getStore, newId } from "./store";
import type { Role, User } from "./types";

const SESSION_COOKIE = "ssc_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface Session { id: string; token: string; userId: string; createdAt: number; expiresAt: number; }

function sessionsCollection() { return "sessions"; }

async function readSessions(): Promise<Session[]> {
  const rows = await getStore().read<Session>(sessionsCollection());
  const now = Date.now();
  return rows.filter((s) => s && s.token && s.expiresAt > now);
}

/** Constant-time string comparison that does not leak length through early exit. */
export function safeEqual(a: string, b: string): boolean {
  const ah = scryptSync(a, "cmp", 32);
  const bh = scryptSync(b, "cmp", 32);
  return timingSafeEqual(ah, bh);
}

export function hashPassword(password: string, salt: string): string { return scryptSync(password, salt, 64).toString("hex"); }
export function verifyPassword(password: string, salt: string, hash: string): boolean {
  try {
    const a = Buffer.from(hashPassword(password, salt), "hex"); const b = Buffer.from(hash, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch { return false; }
}

export async function createSession(userId: string, ttlMs = SESSION_TTL_MS): Promise<Session> {
  const token = randomBytes(32).toString("hex");
  const session: Session = { id: token, token, userId, createdAt: Date.now(), expiresAt: Date.now() + ttlMs };
  // Insert instead of read-all/write-all so a concurrent sign-in cannot
  // overwrite another student's session.
  await getStore().insert<Session>(sessionsCollection(), session);
  return session;
}

export async function destroySession(token: string): Promise<void> {
  await getStore().remove(sessionsCollection(), token);
}

export async function destroyUserSessions(userId: string): Promise<void> {
  const sessions = await readSessions();
  for (const s of sessions.filter((x) => x.userId === userId)) {
    await getStore().remove(sessionsCollection(), s.id);
  }
}

export async function getSessionUser(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const sessions = await readSessions();
  const s = sessions.find((x) => x.token === token && x.expiresAt > Date.now());
  if (!s) return null;
  const users = await getStore().read<User>("users");
  const user = users.find((u) => u.id === s.userId) ?? null;
  if (!user) return null;
  return sanitizeUser(user);
}

export function sanitizeUser(u: User): User {
  const { passwordHash, passwordSalt, ...rest } = u;
  void passwordHash; void passwordSalt;
  return rest as User;
}

export async function countAdmins(): Promise<number> {
  const users = await getStore().read<User>("users");
  return users.filter((u) => u.role === "admin").length;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const users = await getStore().read<User>("users");
  const e = email.trim().toLowerCase();
  return users.find((u) => u.email?.toLowerCase() === e) ?? null;
}

export async function registerUser(input: { name: string; email?: string; password: string; consentGiven: boolean; role?: Role }): Promise<{ user?: User; error?: string }> {
  if (!input.name?.trim()) return { error: "Name is required." };
  if (!input.password || input.password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!input.consentGiven) return { error: "Please give consent to create an account." };
  const store = getStore();
  const users = await store.read<User>("users");
  const email = input.email?.trim().toLowerCase();
  if (email && users.some((u) => u.email?.toLowerCase() === email)) return { error: "An account with this email already exists." };
  const salt = randomBytes(16).toString("hex");
  // Students only here. Administrators are created through the one-time,
  // setup-key protected bootstrap route (never through public registration).
  const user: User = {
    id: newId("u-"), name: input.name.trim(), email, role: "student",
    createdAt: new Date().toISOString(), consentGivenAt: new Date().toISOString(),
    passwordSalt: salt, passwordHash: hashPassword(input.password, salt),
  };
  await store.insert<User>("users", user);
  return { user: sanitizeUser(user) };
}

/** One-time administrator bootstrap. Caller must have verified ADMIN_SETUP_KEY. */
export async function createAdmin(input: { name: string; email: string; password: string }): Promise<{ user?: User; error?: string }> {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  if (!name) return { error: "Name is required." };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "A valid email is required." };
  if (!input.password || input.password.length < 10) return { error: "Admin password must be at least 10 characters." };
  if ((await countAdmins()) > 0) return { error: "An administrator already exists. Sign in instead." };
  if (await findUserByEmail(email)) return { error: "An account with this email already exists." };

  const salt = randomBytes(16).toString("hex");
  const user: User = {
    id: newId("u-"), name, email, role: "admin",
    createdAt: new Date().toISOString(), consentGivenAt: new Date().toISOString(),
    passwordSalt: salt, passwordHash: hashPassword(input.password, salt),
  };
  await getStore().insert<User>("users", user);
  return { user: sanitizeUser(user) };
}

export async function loginUser(email: string, password: string): Promise<{ user?: User; error?: string }> {
  const store = getStore();
  const users = await store.read<User>("users");
  const user = users.find((u) => u.email?.toLowerCase() === email.trim().toLowerCase());
  if (!user || !user.passwordHash || !user.passwordSalt) return { error: "Invalid email or password." };
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) return { error: "Invalid email or password." };
  return { user: sanitizeUser(user) };
}

export async function deleteUserData(userId: string): Promise<void> {
  const store = getStore();
  await store.remove("users", userId);
  await destroyUserSessions(userId);
  // delete user-owned documents
  const docs = await store.read<{ id: string; uploadedBy?: string }>("documents");
  for (const d of docs.filter((d) => d.uploadedBy === userId)) await store.remove("documents", d.id);
}

export async function exportUserData(userId: string): Promise<unknown> {
  const store = getStore();
  const users = await store.read<User>("users");
  const raw = users.find((u) => u.id === userId);
  if (!raw) return { error: "Not found" };
  const user = sanitizeUser(raw);
  const docs = (await store.read<{ id: string; uploadedBy?: string }>("documents")).filter((d) => d.uploadedBy === userId);
  return { user, documents: docs, exportedAt: new Date().toISOString() };
}

// cookie config
export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export function sessionCookieOptions(maxAgeMs = SESSION_TTL_MS) {
  return {
    httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: Math.floor(maxAgeMs / 1000),
  };
}

export function adminSessionCookieOptions() { return sessionCookieOptions(ADMIN_SESSION_TTL_MS); }

export async function isAdmin(token: string | undefined): Promise<boolean> {
  const u = await getSessionUser(token);
  return u?.role === "admin";
}
