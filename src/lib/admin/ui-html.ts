/**
 * اجزای HTML مشترک پنل‌ها — کوچک، بدون وابستگی
 * (کامپوننت‌های کلان در src/components/admin-shell.ts هستند)
 */

import { html, type SafeHtml } from "../html";

/** آمار کارت — برچسب، مقدار، زیرنویس */
export function StatCard(opts: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}): SafeHtml {
  return html`
    <div class="admin-stat${opts.accent ? " admin-stat--accent" : ""}">
      <span class="admin-stat-label">${opts.label}</span>
      <strong class="admin-stat-value">${opts.value}</strong>
      ${opts.sub ? html`<span class="admin-stat-sub">${opts.sub}</span>` : ""}
    </div>
  `;
}

/** پیام هشدار/موفقیت */
export function Alert(kind: "error" | "ok" | "info" | "warn", message: string): SafeHtml {
  return html`<div class="admin-alert admin-alert-${kind}" role="${kind === "error" ? "alert" : "status"}">${message}</div>`;
}

/** حالت خالی با آیکون و اقدام اختیاری */
export function EmptyState(opts: { icon: SafeHtml; title: string; body?: string; action?: SafeHtml }): SafeHtml {
  return html`
    <div class="admin-empty">
      <div class="admin-empty-icon">${opts.icon}</div>
      <p style="margin:0 0 .35rem;font-weight:600;color:var(--c-ink)">${opts.title}</p>
      ${opts.body ? html`<p style="margin:0">${opts.body}</p>` : ""}
      ${opts.action ? html`<div style="margin-block-start:1rem">${opts.action}</div>` : ""}
    </div>
  `;
}

/** ردیف نوار افقی برای گزارش‌ها */
export function BarRow(opts: { label: string; value: number; max: number; fa?: boolean; suffix?: string }): SafeHtml {
  const pct = opts.max > 0 ? Math.max(1.2, Math.round((opts.value / opts.max) * 100)) : 0;
  return html`
    <div class="admin-bar-row">
      <span class="admin-bar-label" title="${opts.label}">${opts.label}</span>
      <span class="admin-bar-track"><span class="admin-bar-fill" style="inline-size:${pct}%"></span></span>
      <span class="admin-bar-value">${opts.value.toLocaleString("en-US")}${opts.suffix ? html`<span style="opacity:.6"> ${opts.suffix}</span>` : ""}</span>
    </div>
  `;
}

/** ردیف سلامت */
export function HealthRow(opts: { label: string; value: string; state: "ok" | "warn" | "bad" }): SafeHtml {
  return html`
    <div class="admin-health-row">
      <span class="admin-health-dot admin-health-dot--${opts.state}" aria-hidden="true"></span>
      <span class="admin-health-label">${opts.label}</span>
      <span class="admin-health-value">${opts.value}</span>
    </div>
  `;
}
