/**
 * منطق صفحه سبد استعلام — تولید خودکار از public/js/cart-page.ts (ویرایش نکنید)
 * منبع: public/js/cart-page.ts
 */
import { formatWeightFa, toPersianDigits } from "./weight-core.js";
import {
  buildQuoteMessage,
  buildWhatsappUrl,
  isValidWhatsappNumber,
  totalPieces,
  totalWeightSoot
} from "./whatsapp.js";
const CART_KEY = "masi_cart_v1";
function readConfig() {
  const body = document.body;
  return {
    siteUrl: body.getAttribute("data-site-url") ?? "https://masi.gold",
    whatsappNumber: (body.getAttribute("data-wa-number") ?? "").replace(/[^\d]/g, ""),
    contactUrl: "/contact"
  };
}
function readCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => Boolean(item) && typeof item.slug === "string" && item.slug.length > 0 && Number.isFinite(Number(item.weightSoot))
    );
  } catch {
    return [];
  }
}
function writeCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("masi:cart", { detail: { items } }));
  } catch {
    showToast("\u0630\u062E\u06CC\u0631\u0647\u200C\u06CC \u0633\u0628\u062F \u062F\u0631 \u0627\u06CC\u0646 \u0645\u0631\u0648\u0631\u06AF\u0631 \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F.");
  }
}
function quantityOf(item) {
  const n = Math.trunc(Number(item.quantity));
  return !Number.isFinite(n) || n < 1 ? 1 : Math.min(99, n);
}
function showToast(message, kind = "ok") {
  const toast = document.querySelector("[data-toast]");
  if (!toast) {
    console.log("[cart]", message);
    return;
  }
  toast.innerHTML = kind === "ok" ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span></span>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/></svg><span></span>';
  const label = toast.querySelector("span");
  if (label) label.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3200);
}
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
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
function updateCartCount(items) {
  const count = totalPieces(items);
  const label = count > 99 ? `${toPersianDigits(99)}+` : toPersianDigits(count);
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = label;
    node.classList.toggle("is-visible", count > 0);
    node.classList.toggle("is-wide", count > 99);
  });
}
function initCartPage() {
  const root = document.querySelector("[data-cart-root]");
  if (!root) return;
  const config = readConfig();
  const emptyBox = document.querySelector("[data-cart-empty]");
  const summary = document.querySelector("[data-cart-summary]");
  const footnote = document.querySelector("[data-cart-footnote]");
  const sticky = document.querySelector("[data-cart-sticky]");
  const template = document.querySelector("#cart-item-tpl");
  const hasWhatsapp = isValidWhatsappNumber(config.whatsappNumber);
  if (!template) return;
  function quoteMessage(items) {
    return buildQuoteMessage(items, {
      siteUrl: config.siteUrl,
      whatsappNumber: config.whatsappNumber
    });
  }
  function syncWhatsappLinks(items) {
    const message = quoteMessage(items);
    const waUrl = buildWhatsappUrl(message, config.whatsappNumber);
    document.querySelectorAll("[data-cart-wa]").forEach((link) => {
      if (waUrl) {
        link.href = waUrl;
        link.target = "_blank";
        link.rel = "noopener";
      } else {
        link.href = config.contactUrl;
        link.removeAttribute("target");
      }
    });
  }
  function render() {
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
      const node = template.content.firstElementChild?.cloneNode(true);
      if (!node) return;
      const qty = quantityOf(item);
      const link = node.querySelector("[data-item-link]");
      const img = node.querySelector("[data-item-img]");
      const title = node.querySelector("[data-item-title]");
      const weight = node.querySelector("[data-item-weight]");
      const qtyEl = node.querySelector("[data-item-qty]");
      const lineWeight = node.querySelector("[data-item-line-weight]");
      const href = `/products/${item.slug}`;
      if (link) link.href = href;
      if (title) {
        title.href = href;
        title.textContent = item.title;
      }
      if (weight) weight.textContent = formatWeightFa(Number(item.weightSoot));
      if (qtyEl) qtyEl.textContent = toPersianDigits(qty);
      if (lineWeight) {
        lineWeight.textContent = qty > 1 ? `\u062C\u0645\u0639: ${formatWeightFa(Number(item.weightSoot) * qty)}` : "";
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
        if (removed) showToast(`\xAB${removed.title}\xBB \u0627\u0632 \u0633\u0628\u062F \u062D\u0630\u0641 \u0634\u062F.`);
        render();
      });
      root.appendChild(node);
    });
    const pieces = totalPieces(items);
    const totalSoot = totalWeightSoot(items);
    const totalQtyEl = document.querySelector("[data-cart-total-qty]");
    if (totalQtyEl) totalQtyEl.textContent = toPersianDigits(pieces);
    const totalWeightEl = document.querySelector("[data-cart-total-weight]");
    if (totalWeightEl) totalWeightEl.textContent = formatWeightFa(totalSoot);
    const stickyCount = document.querySelector("[data-cart-sticky-count]");
    if (stickyCount) stickyCount.textContent = toPersianDigits(items.length);
    const stickyWeight = document.querySelector("[data-cart-sticky-weight]");
    if (stickyWeight) stickyWeight.textContent = formatWeightFa(totalSoot);
    syncWhatsappLinks(items);
    updateCartCount(items);
    if (sticky) setupSticky(sticky, summary, root);
  }
  function mutate(slug, patch) {
    const items = readCart();
    const line = items.find((item) => item.slug === slug);
    if (!line) return;
    patch(line);
    writeCart(items);
    render();
  }
  let stickyObserver = null;
  let onScroll = null;
  function setupSticky(stickyEl, summaryEl, rootEl) {
    if (stickyObserver) stickyObserver.disconnect();
    stickyObserver = null;
    if (onScroll) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      onScroll = null;
    }
    const smallScreen = window.matchMedia("(max-width: 719px)");
    const update = (visible) => {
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
      const firstItem = rootEl.querySelector(".cart-item");
      const summaryRect = summaryEl?.getBoundingClientRect();
      const footerEl = document.querySelector("footer");
      const passedFirst = firstItem ? firstItem.getBoundingClientRect().bottom < 0 : true;
      const summaryInView = summaryRect ? summaryRect.top < window.innerHeight && summaryRect.bottom > 0 : false;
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
  document.querySelector("[data-cart-copy]")?.addEventListener("click", async () => {
    const items = readCart();
    if (items.length === 0) {
      showToast("\u0633\u0628\u062F \u062E\u0627\u0644\u06CC \u0627\u0633\u062A.", "warn");
      return;
    }
    const ok = await copyText(quoteMessage(items));
    showToast(
      ok ? "\u0645\u062A\u0646 \u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u06A9\u067E\u06CC \u0634\u062F\u061B \u062F\u0631 \u0648\u0627\u062A\u0633\u0627\u067E \u0628\u0686\u0633\u0628\u0627\u0646\u06CC\u062F." : "\u06A9\u067E\u06CC \u062E\u0648\u062F\u06A9\u0627\u0631 \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F\u061B \u0645\u062A\u0646 \u0631\u0627 \u0627\u0632 \u062F\u06A9\u0645\u0647\u200C\u06CC \u0648\u0627\u062A\u0633\u0627\u067E \u0628\u0641\u0631\u0633\u062A\u06CC\u062F.",
      ok ? "ok" : "warn"
    );
  });
  document.querySelector("[data-cart-clear]")?.addEventListener("click", () => {
    if (readCart().length === 0) return;
    writeCart([]);
    render();
    showToast("\u0633\u0628\u062F \u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u067E\u0627\u06A9 \u0634\u062F.");
  });
  render();
  window.addEventListener("masi:cart", render);
  window.addEventListener("storage", (event) => {
    if (event.key === CART_KEY) render();
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCartPage, { once: true });
} else {
  initCartPage();
}
