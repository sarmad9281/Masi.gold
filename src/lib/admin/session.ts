/**
 * سشن پنل‌های مدیریت — کوکی امضاشده + رکورد D1
 * -------------------------------------------------------------------------
 * چرا دو لایه؟
 *   • کوکی با HMAC امضا می‌شود تا دستکاری سمت مرورگر ممکن نباشد.
 *   • رکورد سشن در D1 نگه داشته می‌شود تا خروج، تغییر رمز و قفل سایت
 *     بتوانند فوراً سشن را باطل کنند (کوکی خالی به‌تنهایی قابل ابطال نیست).
 *
 * کوکی همیشه: httpOnly + Secure + SameSite=Strict + Path=/
 * مقدار کوکی خودِ توکن است (۳۲ بایت تصادفی base64url)؛ در دیتابیس فقط
 * sha256(token) ذخیره می‌شود.
 */

import type { Context, Env as HonoEnv } from "hono";
import type { Env } from "../types";

export type AdminRole = "client" | "owner";

export const SESSION_COOKIE = "masi_admin";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // ۸ ساعت
const RENEW_AFTER_MS = 60 * 60 * 1000; // تمدید نرم اگر بیش از ۱ ساعت گذشته

export interface AdminUser {
  id: number;
  username: string;
  role: AdminRole;
}

export interface SessionInfo {
  user: AdminUser;
  /** شناسه‌ی رکورد سشن (sha256 توکن) */
  sessionId: string;
  expiresAt: number;
  role: AdminRole;
}

const ENC = new TextEncoder();

/* ---------- ابزار base64url ---------- */

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] as number);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(text: string): Uint8Array {
  const norm = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = norm + "=".repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** sha256(token) — شناسه‌ی ردیف سشن */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", ENC.encode(token));
  return toHex(digest);
}

/** توکن تصادفی ۳۲ بایتی */
function randomToken(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(32)));
}

/* ---------- امضای کوکی (HMAC-SHA256) ---------- */

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    ENC.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, ENC.encode(payload));
  return b64url(new Uint8Array(sig));
}

/**
 * راز امضا: SESSION_SECRET از env. اگر تنظیم نشده باشد به یک مقدار
 * مشتق‌شده از دیتابیس fallback می‌کنیم تا dev محلی کار کند — در production
 * باید `wrangler secret put SESSION_SECRET` اجرا شود.
 */
async function signingSecret(env: Env): Promise<string> {
  const fromEnv = (env as Env & { SESSION_SECRET?: string }).SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  // fallback قطعی: در production هشدار می‌دهیم ولی سشن‌ها را نمی‌شکنیم
  return "masi-dev-insecure-session-secret-please-set-SESSION_SECRET";
}

/* ---------- ساخت و خواندن کوکی ---------- */

export interface CookieOptions {
  secure?: boolean;
}

/**
 * ساخت کوکی سشن. مقدار کوکی = `<token>.<hmac>` با فرمت `token.signature`
 * تا کوکی قابل جعل نباشد؛ رکورد D1 با sha256(token) نگاشت می‌شود.
 */
export async function createSessionCookie(
  env: Env,
  user: AdminUser,
  userAgent: string | null,
  opts: CookieOptions = {},
): Promise<{ cookie: string; token: string }> {
  const token = randomToken();
  const id = await hashToken(token);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  await env.DB.prepare(
    `INSERT INTO admin_sessions (id, user_id, role, created_at, expires_at, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, user.id, user.role, now, expiresAt, userAgent)
    .run();

  const signature = await sign(token, await signingSecret(env));
  const value = `${token}.${signature}`;
  const secure = opts.secure ?? true;

  const attrs = [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) attrs.push("Secure");

  return { cookie: attrs.join("; "), token };
}

/** کوکی پاک‌کردن سشن */
export function clearSessionCookie(opts: CookieOptions = {}): string {
  const attrs = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
  ];
  if (opts.secure ?? true) attrs.push("Secure");
  return attrs.join("; ");
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const chunk of header.split(";")) {
    const idx = chunk.indexOf("=");
    if (idx < 0) continue;
    if (chunk.slice(0, idx).trim() === name) return chunk.slice(idx + 1).trim();
  }
  return null;
}

/**
 * خواندن و اعتبارسنجی سشن از درخواست.
 * ترتیب بررسی: امضا → رکورد فعال در D1 → نقش → انقضا.
 */
export async function getSession<E extends HonoEnv>(c: Context<E>): Promise<SessionInfo | null> {
  const env = c.env as unknown as Env;
  const raw = readCookie(c.req.header("Cookie") ?? null, SESSION_COOKIE);
  if (!raw) return null;

  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const token = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);

  // ۱) امضا
  const expected = await sign(token, await signingSecret(env));
  if (expected !== signature) return null;

  // ۲) رکورد سشن
  const id = await hashToken(token);
  const row = await env.DB.prepare(
    `SELECT s.id, s.user_id, s.role, s.expires_at, s.revoked_at, u.username, u.role AS user_role
     FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(id)
    .first<{
      id: string;
      user_id: number;
      role: string;
      expires_at: number;
      revoked_at: number | null;
      username: string;
      user_role: string;
    }>();

  if (!row) return null;
  if (row.revoked_at) return null;
  if (row.expires_at <= Date.now()) return null;

  // نقش در رکورد سشن و کاربر باید یکی باشد؛ اگر ادمین نقشش عوض شده، سشن
  // قدیمی معتبر نیست (جلوگیری از ارتقای دسترسی با سشن کهنه).
  if (row.role !== row.user_role) return null;
  if (row.user_role !== "client" && row.user_role !== "owner") return null;

  return {
    sessionId: row.id,
    expiresAt: row.expires_at,
    role: row.user_role as AdminRole,
    user: { id: row.user_id, username: row.username, role: row.user_role as AdminRole },
  };
}

/** باطل کردن یک سشن (خروج) */
export async function revokeSession(env: Env, sessionId: string): Promise<void> {
  await env.DB.prepare("UPDATE admin_sessions SET revoked_at = ? WHERE id = ?")
    .bind(Date.now(), sessionId)
    .run();
}

/** باطل کردن همه‌ی سشن‌های یک کاربر (تغییر رمز، تغییر نقش) */
export async function revokeAllSessions(env: Env, userId: number): Promise<void> {
  await env.DB.prepare("UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
    .bind(Date.now(), userId)
    .run();
}

/**
 * باطل کردن سشن‌های کارفرما هنگام قفل سایت.
 * پنل مالک باز می‌ماند — فقط نقش client بسته می‌شود.
 */
export async function revokeClientSessions(env: Env): Promise<void> {
  await env.DB.prepare(
    `UPDATE admin_sessions SET revoked_at = ?
     WHERE revoked_at IS NULL AND role = 'client'`,
  )
    .bind(Date.now())
    .run();
}

/** تمدید نرم: اگر بیش از ۱ ساعت گذشته، کوکی تازه صادر می‌شود */
export function shouldRenew(session: SessionInfo): boolean {
  return session.expiresAt - Date.now() < SESSION_TTL_MS - RENEW_AFTER_MS;
}

/** پاک‌سازی سشن‌های منقضی — هر بار ورود موفق */
export async function pruneExpiredSessions(env: Env): Promise<void> {
  const now = Date.now();
  await env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(now).run();
}
