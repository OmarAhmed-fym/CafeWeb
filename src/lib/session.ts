import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./schema";

export const COOKIE = "cafe_session";
export const SESSION_SECONDS = 60 * 60 * 12;

function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function sessionCookie(user: { id: number; passwordHash: string }) {
  const secure = process.env.VERCEL || process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  return `${COOKIE}=${createSession(user)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure}`;
}

// the password hash is part of the signature, so changing a password logs that user out
export function createSession(user: { id: number; passwordHash: string }) {
  const payload = `${user.id}.${Date.now() + SESSION_SECONDS * 1000}`;
  return `${payload}.${sign(payload + user.passwordHash)}`;
}

export async function userFromCookie(header: string | null | undefined) {
  const value = header?.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  const [id, expires, signature] = value?.split(".") ?? [];
  if (!signature || !(Number(expires) > Date.now())) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, Number(id) || 0) });
  if (!user?.active) return null;
  const expected = Buffer.from(sign(`${id}.${expires}${user.passwordHash}`));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? user : null;
}
