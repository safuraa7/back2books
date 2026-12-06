// Optional student accounts. Guest access is always available (no personal
// info required). Secure: scrypt password hashing, httpOnly session cookies,
// server-side sessions, consent, data export + deletion. SERVER-ONLY.

import { promises as fs } from "fs";
import { scryptSync, randomBytes, timingSafeEqual } from "crypto";
import { getStore, newId, DATA_DIR } from "./store";
import type { Role, User } from "./types";

const SESSION_COOKIE = "ssc_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface Session { token: string; userId: string; createdAt: number; expiresAt: number; }

function sessionsFile() { return DATA_DIR + "/sessions.json"; }

async function readSessions(): Promise<Session[]> { try { return JSON.parse(await fs.readFile(sessionsFile(), "utf-8")); } catch { return []; } }
async function writeSessions(s: Session[]) { await fs.mkdir(DATA_DIR, { recursive: true }); await fs.writeFile(sessionsFile(), JSON.stringify(s, null, 2)); }

export function hashPassword(password: string, salt: string): string { return scryptSync(password, salt, 64).toString("hex"); }
export function verifyPassword(password: string, salt: string, hash: string): boolean {
  const a = Buffer.from(hashPassword(password, salt), "hex"); const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession(userId: string): Promise<Session> {
  const token = randomBytes(32).toString("hex");
  const sessions = await readSessions();
  const session: Session = { token, userId, createdAt: Date.now(), expiresAt: Date.now() + SESSION_TTL_MS };
  sessions.push(session);
  await writeSessions(sessions.filter((s) => s.expiresAt > Date.now()));
  return session;
}

export async function destroySession(token: string): Promise<void> {
  const sessions = await readSessions();
  await writeSessions(sessions.filter((s) => s.token !== token));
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

export async function registerUser(input: { name: string; email?: string; password: string; consentGiven: boolean; role?: Role }): Promise<{ user?: User; error?: string }> {
  if (!input.name?.trim()) return { error: "Name is required." };
  if (!input.password || input.password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!input.consentGiven) return { error: "Please give consent to create an account." };
  const store = getStore();
  const users = await store.read<User>("users");
  const email = input.email?.trim().toLowerCase();
  if (email && users.some((u) => u.email?.toLowerCase() === email)) return { error: "An account with this email already exists." };
  const salt = randomBytes(16).toString("hex");
  // first user becomes admin? No — keep least privilege; admin must be granted. We seed an admin separately.
  const user: User = {
    id: newId("u-"), name: input.name.trim(), email, role: input.role ?? "student",
    createdAt: new Date().toISOString(), consentGivenAt: new Date().toISOString(),
    passwordSalt: salt, passwordHash: hashPassword(input.password, salt),
  };
  await store.insert<User>("users", user);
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
  const sessions = await readSessions();
  await writeSessions(sessions.filter((s) => s.userId !== userId));
  // delete user-owned documents
  const docs = await store.read<{ id: string; uploadedBy?: string }>("documents");
  for (const d of docs.filter((d) => d.uploadedBy === userId)) await store.remove("documents", d.id);
}

export async function exportUserData(userId: string): Promise<unknown> {
  const store = getStore();
  const users = await store.read<User>("users");
  const user = sanitizeUser(users.find((u) => u.id === userId)!);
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

export async function isAdmin(token: string | undefined): Promise<boolean> {
  const u = await getSessionUser(token);
  return u?.role === "admin";
}
