// Admin access for /admin and /api/admin/*.
//
// A person logs in with ADMIN_PASSWORD (from .env) and gets a signed, httpOnly
// cookie. Scripts (the Telegram bot, the sync script) send SOURCING_API_KEY in
// an `x-api-key` header instead.

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE = "koloko_admin";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

function secret(): string | null {
  const pw = process.env.ADMIN_PASSWORD?.trim();
  return pw ? pw : null;
}

function sign(value: string, key: string): string {
  return crypto.createHmac("sha256", key).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function adminConfigured(): boolean {
  return secret() !== null;
}

export function checkPassword(input: string): boolean {
  const pw = secret();
  return pw !== null && safeEqual(sign(input, "pw"), sign(pw, "pw"));
}

function makeToken(): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD is not set");
  const exp = String(Date.now() + MAX_AGE_S * 1000);
  return `${exp}.${sign(exp, key)}`;
}

function tokenValid(token: string | undefined): boolean {
  const key = secret();
  if (!key || !token) return false;
  const [exp, mac] = token.split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  return safeEqual(mac, sign(exp, key));
}

export async function startAdminSession(): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, makeToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** For server components and server actions. */
export async function isAdmin(): Promise<boolean> {
  return tokenValid((await cookies()).get(ADMIN_COOKIE)?.value);
}

function apiKeyValid(req: NextRequest): boolean {
  const expected = process.env.SOURCING_API_KEY?.trim();
  if (!expected) return false;
  const provided =
    req.headers.get("x-api-key")?.trim() ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ||
    "";
  return safeEqual(provided, expected);
}

/** For route handlers: returns a 401 response, or null when the caller is allowed. */
export function requireAdmin(req: NextRequest): NextResponse | null {
  if (tokenValid(req.cookies.get(ADMIN_COOKIE)?.value) || apiKeyValid(req)) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
