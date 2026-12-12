/**
 * cart-page.ts — منطق صفحه سبد استعلام
 * ------------------------------------------------------------------
 * از همان ماژول‌های تولیدشده‌ی `public/js/whatsapp.js` و `weight-core.js`
 * استفاده می‌کند که Worker هم از آن‌ها می‌سازد → قالب پیام یکسان.
 *
 * خروجی: public/js/cart-page.js (از طریق scripts/build-client.mjs)
 */
import { formatWeightFa, toPersianDigits } from "./weight-core.js";
import {
  buildQuoteMessage,
  buildWhatsappUrl,
  isValidWhatsappNumber,
  totalPieces,
  totalWeightSoot,
  type QuoteItem,
} from "./whatsapp.js";

const CART_KEY = "masi_cart_v1";

/** آدرس/تنظیمات از تگ body خوانده می‌شود (SSR) */
function readConfig() {
  const body = document.body;
  return {
    siteUrl: body.getAttribute("data-site-url") ?? "https://masi.gold",
    whatsappNumber: (body.getAttribute("data-wa-number") ?? "").replace(/[^\d]/g, ""),
    contactUrl: "/contact",
  };
}

function readCart(): QuoteItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuoteItem =>
        Boolean(item) && typeof item.slug === "string" && item.slug.length > 0 && Number.isFinite(Number(item.weightSoot)),
    );
  } catch {
    return [];
  }
}

function writeCart(items: QuoteItem[]): void {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("masi:cart", { detail: { items } }));
  } catch {
    showToast("ذخیره‌ی سبد در این مرورگر ممکن نشد.");
  }
}

function quantityOf(item: QuoteItem): number {
  const n = Math.trunc(Number(item.quantity));
  return !Number.isFinite(n) || n < 1 ? 1 : Math.min(99, n);
}

function showToast(message: string, kind: "ok" | "warn" = "ok"): void {
  const toast = document.querySelector<HTMLElement>("[data-toast]");
  if (!toast) {
    console.log("[cart]", message);
    return;
  }
  toast.innerHTML = kind === "ok"
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span></span>'
    : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/></svg><span></span>';
  const label = toast.querySelector("span");
  if (label) label.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout((showToast as unknown as { timer?: number }).timer);
  (showToast as unknown as { timer?: number }).timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3200);
}

/** کپی با fallback برای مرورگرهای قدیمی/محیط‌های بدون clipboard API */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* سراغ fallback می‌رویم */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function updateCartCount(items: QuoteItem[]): void {
  const count = totalPieces(items);
  /* بج کوچک است — بالای ۹۹ به «۹۹+» خلاصه می‌شود تا همبرگر هدر نشکند */
  const label = count > 99 ? `${toPersianDigits(99)}+` : toPersianDigits(count);
  document.querySelectorAll<HTMLElement>("[data-cart-count]").forEach((node) => {
    node.textContent = label;
    node.classList.toggle("is-visible", count > 0);
    node.classList.toggle("is-wide", count > 99);
  });
}

function initCartPage(): void {
  const root = document.querySelector<HTMLElement>("[data-cart-root]");
  if (!root) return;

  const config = readConfig();
  const emptyBox = document.querySelector<HTMLElement>("[data-cart-empty]");
  const summary = document.querySelector<HTMLElement>("[data-cart-summary]");
  const footnote = document.querySelector<HTMLElement>("[data-cart-footnote]");
  const sticky = document.querySelector<HTMLElement>("[data-cart-sticky]");
  const template = document.querySelector<HTMLTemplateElement>("#cart-item-tpl");
  const hasWhatsapp = isValidWhatsappNumber(config.whatsappNumber);

  if (!template) return;

  /** یک منبع پیام برای هر سه دکمه (CTA اصلی، چسبان، PDP) */
  function quoteMessage(items: QuoteItem[]): string {
    return buildQuoteMessage(items, {
      siteUrl: config.siteUrl,
      whatsappNumber: config.whatsappNumber,
    });
  }

  function syncWhatsappLinks(items: QuoteItem[]): void {
    const message = quoteMessage(items);
    const waUrl = buildWhatsappUrl(message, config.whatsappNumber);

    document.querySelectorAll<HTMLAnchorElement>("[data-cart-wa]").forEach((link) => {
      if (waUrl) {
        link.href = waUrl;
        link.target = "_blank";
        link.rel = "noopener";
      } else {
        /* محافظ: بدون شماره معتبر → صفحه تماس */
        link.href = config.contactUrl;
        link.removeAttribute("target");
      }
    });
  }

  function render(): void {
    const items = readCart();
    root.innerHTML = "";

    if (items.length === 0) {
      root.hidden = true;
      if (emptyBox) emptyBox.hidden = false;
      if (summary) summary.hidden = true;
      if (footnote) footnote.hidden = true;
      if (sticky) sticky.hidden = true;
      updateCartCount([]);
      return;
    }

    if (emptyBox) emptyBox.hidden = true;
    root.hidden = false;
    if (summary) summary.hidden = false;
    if (footnote) footnote.hidden = false;
    if (sticky) sticky.hidden = false;

    items.forEach((item, index) => {
      const node = template.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
      if (!node) return;

      const qty = quantityOf(item);
      const link = node.querySelector<HTMLAnchorElement>("[data-item-link]");
      const img = node.querySelector<HTMLImageElement>("[data-item-img]");
      const title = node.querySelector<HTMLAnchorElement>("[data-item-title]");
      const weight = node.querySelector<HTMLElement>("[data-item-weight]");
      const qtyEl = node.querySelector<HTMLElement>("[data-item-qty]");
      const lineWeight = node.querySelector<HTMLElement>("[data-item-line-weight]");
      const href = `/products/${item.slug}`;

      if (link) link.href = href;
      if (title) {
        title.href = href;
        title.textContent = item.title;
      }
      if (weight) weight.textContent = formatWeightFa(Number(item.weightSoot));
      if (qtyEl) qtyEl.textContent = toPersianDigits(qty);
      if (lineWeight) {
        lineWeight.textContent = qty > 1 ? `جمع: ${formatWeightFa(Number(item.weightSoot) * qty)}` : "";
      }

      if (img) {
        if (item.image) {
          const base = String(item.image).replace(/\/01$/, "/01");
          img.src = `${base}-400.webp`;
          img.srcset = `${base}-400.webp 400w, ${base}-800.webp 800w`;
          img.sizes = "96px";
          img.alt = item.alt ?? item.title;
        } else {
          img.remove();
          if (link) link.classList.add("cart-item__media--placeholder");
        }
      }

      /* استپر تعداد — با شناسه‌ی slug (نه ایندکس) تا ترتیب تغییر نکند */
      node.querySelector("[data-item-minus]")?.addEventListener("click", () => {
        mutate(item.slug, (line) => {
          line.quantity = Math.max(1, quantityOf(line) - 1);
        });
      });

      node.querySelector("[data-item-plus]")?.addEventListener("click", () => {
        mutate(item.slug, (line) => {
          line.quantity = Math.min(99, quantityOf(line) + 1);
        });
      });

      node.querySelector("[data-item-remove]")?.addEventListener("click", () => {
        const current = readCart();
        const removed = current.find((line) => line.slug === item.slug);
        writeCart(current.filter((line) => line.slug !== item.slug));
        if (removed) showToast(`«${removed.title}» از سبد حذف شد.`);
        render();
      });

      root.appendChild(node);
    });

    /* خلاصه: تعداد و وزن کل (هر دو از توابع مشترک) */
    const pieces = totalPieces(items);
    const totalSoot = totalWeightSoot(items);

    const totalQtyEl = document.querySelector<HTMLElement>("[data-cart-total-qty]");
    if (totalQtyEl) totalQtyEl.textContent = toPersianDigits(pieces);

    const totalWeightEl = document.querySelector<HTMLElement>("[data-cart-total-weight]");
    if (totalWeightEl) totalWeightEl.textContent = formatWeightFa(totalSoot);

    const stickyCount = document.querySelector<HTMLElement>("[data-cart-sticky-count]");
    if (stickyCount) stickyCount.textContent = toPersianDigits(items.length);
    const stickyWeight = document.querySelector<HTMLElement>("[data-cart-sticky-weight]");
    if (stickyWeight) stickyWeight.textContent = formatWeightFa(totalSoot);

    syncWhatsappLinks(items);
    updateCartCount(items);

    /* نوار چسبان: فقط موبایل و فقط وقتی خلاصه از دید خارج شود */
    if (sticky) setupSticky(sticky, summary, root);
  }

  function mutate(slug: string, patch: (line: QuoteItem) => void): void {
    const items = readCart();
    const line = items.find((item) => item.slug === slug);
    if (!line) return;
    patch(line);
    writeCart(items);
    render();
  }

  /* نوار چسبان پایین (فقط موبایل): هدفش این است که وقتی کاربر در لیست بلند
     اسکرول می‌کند، همیشه یک راه سریع برای رفتن به واتساپ داشته باشد.
     پس از عبور از «خط تای» (بعد از اولین کارت) ظاهر می‌شود و وقتی به خلاصه‌ی
     انتهای صفحه رسید مخفی می‌شود (چون خود دکمه‌ی اصلی آنجا هست). */
  let stickyObserver: IntersectionObserver | null = null;
  let onScroll: (() => void) | null = null;

  function setupSticky(stickyEl: HTMLElement, summaryEl: HTMLElement | null, rootEl: HTMLElement): void {
    if (stickyObserver) stickyObserver.disconnect();
    stickyObserver = null;
    if (onScroll) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      onScroll = null;
    }

    const smallScreen = window.matchMedia("(max-width: 719px)");
    const update = (visible: boolean) => {
      stickyEl.classList.toggle("is-visible", visible && smallScreen.matches);
    };

    if (!smallScreen.matches) {
      update(false);
      return;
    }

    const check = () => {
      if (!smallScreen.matches) {
        update(false);
        return;
      }
      const firstItem = rootEl.querySelector<HTMLElement>(".cart-item");
      const summaryRect = summaryEl?.getBoundingClientRect();
      const footerEl = document.querySelector<HTMLElement>("footer");
      /* فقط وقتی اولین کارت کامل از بالای صفحه رد شده باشد روشن شود */
      const passedFirst = firstItem ? firstItem.getBoundingClientRect().bottom < 0 : true;
      /* وقتی خلاصه در دید است، دکمه‌ی اصلی خودش هست → نوار لازم نیست */
      const summaryInView = summaryRect
        ? summaryRect.top < window.innerHeight && summaryRect.bottom > 0
        : false;
      /* ورود به فوتر → نوار کنار برود تا محتوا را نپوشاند */
      const footerRect = footerEl?.getBoundingClientRect();
      const footerInView = footerRect ? footerRect.top < window.innerHeight * 0.9 : false;
      update(passedFirst && !summaryInView && !footerInView);
    };

    onScroll = check;
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check, { passive: true });
    if (summaryEl && "IntersectionObserver" in window) {
      stickyObserver = new IntersectionObserver(check, { threshold: [0, 0.25, 0.6, 1] });
      stickyObserver.observe(summaryEl);
    }
    check();
  }

  /* ---------- کپی متن استعلام ---------- */
  document.querySelector("[data-cart-copy]")?.addEventListener("click", async () => {
    const items = readCart();
    if (items.length === 0) {
      showToast("سبد خالی است.", "warn");
      return;
    }
    const ok = await copyText(quoteMessage(items));
    showToast(
      ok ? "متن استعلام کپی شد؛ در واتساپ بچسبانید." : "کپی خودکار ممکن نشد؛ متن را از دکمه‌ی واتساپ بفرستید.",
      ok ? "ok" : "warn",
    );
  });

  /* ---------- پاک کردن سبد ---------- */
  document.querySelector("[data-cart-clear]")?.addEventListener("click", () => {
    if (readCart().length === 0) return;
    writeCart([]);
    render();
    showToast("سبد استعلام پاک شد.");
  });

  render();
  window.addEventListener("masi:cart", render);
  window.addEventListener("storage", (event) => {
    if ((event as StorageEvent).key === CART_KEY) render();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCartPage, { once: true });
} else {
  initCartPage();
}
