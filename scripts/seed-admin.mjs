#!/usr/bin/env node
/**
 * seed-admin.mjs — تعیین رمز حساب‌های مدیریت
 * -------------------------------------------------------------------------
 * رمزها با PBKDF2-SHA256 و نمک تصادفی هش می‌شوند؛ SQL نمی‌تواند این کار را
 * انجام دهد، پس این اسکریپت آن را با Web Crypto (همان کد Worker) انجام
 * می‌دهد و نتیجه را با wrangler در D1 می‌نویسد.
 *
 * استفاده:
 *   npm run db:seed:admin -- --owner "MyStrongPass123" --client "OtherPass456"
 *   npm run db:seed:admin -- --owner "MyStrongPass123" --remote
 *
 * اگر رمزی داده نشود، برای همان نقش کاری انجام نمی‌شود (حساب دست‌نخورده
 * می‌ماند). گزینه‌ی --reset هر سشن فعال را هم باطل می‌کند.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";

const ROOT = new URL("..", import.meta.url).pathname;

/* ---------- آرگومان‌ها ---------- */

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};

const ownerPassword = value("--owner");
const clientPassword = value("--client");
const remote = flag("--remote");
const resetSessions = flag("--reset");
/** مسیر state محلی — همان چیزی که wrangler dev با --persist-to استفاده می‌کند */
const persistTo = value("--persist-to");

if (!ownerPassword && !clientPassword) {
  console.error(`
استفاده:
  npm run db:seed:admin -- --owner "<رمز مالک>" [--client "<رمز کارفرما>"] [--remote] [--reset]
  # اگر dev با --persist-to اجرا می‌شود، همان مسیر را هم بدهید:
  npm run db:seed:admin -- --owner "..." --persist-to /tmp/d1state

  --owner    رمز پنل مالک (/owner)
  --client   رمز پنل کارفرما (/admin)
  --remote   روی دیتابیس production (پیش‌فرض: local)
  --reset    همه‌ی سشن‌های فعال را باطل کن

رمز باید حداقل ۱۰ کاراکتر و شامل حرف و رقم باشد.
`);
  process.exit(1);
}

/* ---------- هش با همان کد Worker ---------- */

const source = readFileSync(`${ROOT}src/lib/admin/password.ts`, "utf8");
const { code } = transformSync(source, { loader: "ts", format: "esm", target: "es2022", minify: false });

// importهای نسبی در این فایل وجود ندارد؛ مستقیم اجرا می‌کنیم
const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

function validate(label, password) {
  const result = mod.validatePasswordStrength(password);
  if (!result.ok) {
    console.error(`✗ ${label}: ${result.error}`);
    process.exit(1);
  }
}

if (ownerPassword) validate("رمز مالک", ownerPassword);
if (clientPassword) validate("رمز کارفرما", clientPassword);

/* ---------- نوشتن در D1 ---------- */

function d1(command) {
  const args = ["wrangler", "d1", "execute", "DB", "--local", "--command", command];
  if (remote) {
    args.splice(4, 1); // --local را بردار
    args.push("--remote");
  } else if (persistTo) {
    args.push("--persist-to", persistTo);
  }
  const result = spawnSync("npx", args, { cwd: ROOT, encoding: "utf8" });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    process.exit(result.status ?? 1);
  }
  return result.stdout;
}

function sqlString(value) {
  // هش فقط شامل [A-Za-z0-9+/=$] است — اما برای اطمینان escape می‌کنیم
  return `'${String(value).replace(/'/g, "''")}'`;
}

const scope = remote ? "production (remote)" : "local";
console.log(`\n▸ نوشتن در D1 — ${scope}\n`);

if (ownerPassword) {
  const hash = await mod.hashPassword(ownerPassword);
  d1(
    `INSERT INTO admin_users (username, password_hash, role) VALUES ('owner', ${sqlString(hash)}, 'owner') ` +
      `ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, role = 'owner'`,
  );
  console.log("✓ رمز پنل مالک (/owner) تنظیم شد");
}

if (clientPassword) {
  const hash = await mod.hashPassword(clientPassword);
  d1(
    `INSERT INTO admin_users (username, password_hash, role) VALUES ('client', ${sqlString(hash)}, 'client') ` +
      `ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, role = 'client'`,
  );
  console.log("✓ رمز پنل کارفرما (/admin) تنظیم شد");
}

if (resetSessions) {
  d1(`UPDATE admin_sessions SET revoked_at = ${Date.now()} WHERE revoked_at IS NULL`);
  console.log("✓ همه‌ی سشن‌های فعال باطل شدند");
}

console.log("\nآدرس‌ها:");
console.log("  پنل کارفرما → /admin/login");
console.log("  پنل مالک    → /owner/login\n");
