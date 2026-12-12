/** ابزارهای امن‌سازی و رندر HTML — بدون وابستگی خارجی */

/**
 * رشته‌ی HTML «امن» تولیدشده توسط کامپوننت‌های خودمان.
 * فقط نمونه‌های این کلاس بدون escape درج می‌شوند؛ هر رشته‌ی خام دیگر escape می‌شود.
 */
export class SafeHtml {
  static readonly EMPTY = /* @__PURE__ */ (() => {
    const e = new SafeHtml("");
    return e;
  })();

  constructor(readonly value: string) {}

  toString(): string {
    return this.value;
  }

  /** پیوستن آرایه‌ای از مقادیر امن به یک رشته‌ی امن */
  static join(parts: ReadonlyArray<SafeHtml | string>): SafeHtml {
    return new SafeHtml(parts.map((p) => (p instanceof SafeHtml ? p.value : escapeHtml(p))).join(""));
  }
}

const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** فرار دادن متن برای درج امن در HTML */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (c) => ESCAPE_MAP[c] as string);
}

/** فرار دادن مقدار برای درج در attribute (همان escapeHtml) */
export const escapeAttr = escapeHtml;

/**
 * علامت‌گذاری یک رشته‌ی ثابتِ قابل‌اعتماد (مثل SVG آیکون‌های داخلی) به‌عنوان HTML امن.
 * فقط برای محتوای ثابت کد — هرگز برای ورودی کاربر.
 */
export function raw(markup: string): SafeHtml {
  return new SafeHtml(markup);
}

/**
 * تگ HTML امن با escaping خودکار برای مقادیر خام.
 *
 * - SafeHtml (خروجی همین تگ/کامپوننت‌ها): بدون تغییر درج می‌شود
 * - رشته/عدد: escape می‌شود (ضد XSS)
 * - آرایه: اعضا به همان قواعد درج می‌شوند
 * - null/undefined: حذف می‌شوند
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHtml {
  let out = strings[0] ?? "";
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v instanceof SafeHtml) {
      out += v.value;
    } else if (Array.isArray(v)) {
      for (const item of v) {
        if (item instanceof SafeHtml) out += item.value;
        else if (item !== null && item !== undefined) out += escapeHtml(item);
      }
    } else if (v !== null && v !== undefined) {
      out += escapeHtml(v);
    }
    out += strings[i + 1] ?? "";
  }
  return new SafeHtml(out);
}

/** ساخت URL امن برای درج در href */
export function safeHref(url: string): string {
  const trimmed = url.trim();
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(trimmed) && !/[\s"'<>]/.test(trimmed)) {
    return trimmed;
  }
  return "#";
}
