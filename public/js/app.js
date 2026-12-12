/**
 * Masi.gold — app.js
 * مینیمال، بدون وابستگی، با احترام کامل به prefers-reduced-motion.
 * فاز ۱: هدر اسکرول، هیرو Tilt سه‌بعدی، Toast، شمارنده سبد (خواندن localStorage برای فاز ۳).
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var supportsHover = window.matchMedia("(hover: hover)").matches;

  /* ---------- هدر: سایه هنگام اسکرول ---------- */
  var header = document.querySelector("[data-header]");
  if (header) {
    var lastY = window.scrollY;
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      lastY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- هیرو سه‌بعدی: پارالاکس + Tilt با لمس/درگ ---------- */
  var stage = document.querySelector("[data-tilt-stage]");
  if (stage && !reduceMotion) {
    var raf = 0;
    var targetX = 0, targetY = 0, currentX = 0, currentY = 0;

    var apply = function () {
      raf = 0;
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      stage.style.setProperty("--px", currentX.toFixed(2) + "px");
      stage.style.setProperty("--py", currentY.toFixed(2) + "px");
      stage.style.setProperty("--stage-rx", (-currentY * 0.05).toFixed(2) + "deg");
      stage.style.setProperty("--stage-ry", (currentX * 0.055).toFixed(2) + "deg");
      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        raf = requestAnimationFrame(apply);
      }
    };

    var schedule = function () {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    // ماوس دسکتاپ
    if (supportsHover && finePointer) {
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        targetX = nx * 42;
        targetY = ny * 42;
        schedule();
      }, { passive: true });

      stage.addEventListener("pointerleave", function () {
        targetX = 0;
        targetY = 0;
        schedule();
      }, { passive: true });
    }

    // لمس موبایل — درگ ملایم
    var touchStart = null;
    stage.addEventListener("touchstart", function (e) {
      var t = e.touches[0];
      if (t) touchStart = { x: t.clientX, y: t.clientY };
    }, { passive: true });

    stage.addEventListener("touchmove", function (e) {
      var t = e.touches[0];
      if (!t || !touchStart) return;
      targetX = Math.max(-34, Math.min(34, (t.clientX - touchStart.x) * 0.35));
      targetY = Math.max(-34, Math.min(34, (t.clientY - touchStart.y) * 0.35));
      schedule();
    }, { passive: true });

    stage.addEventListener("touchend", function () {
      touchStart = null;
      targetX = 0;
      targetY = 0;
      schedule();
    }, { passive: true });
  }

  /* ---------- Toast ---------- */
  var toastEl = document.querySelector("[data-toast]");
  var toastTimer = 0;
  function toast(message, iconSvg) {
    if (!toastEl) return;
    toastEl.innerHTML = (iconSvg || "") + "<span></span>";
    toastEl.querySelector("span").textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }
  window.masiToast = toast;

  /* ---------- شمارنده سبد استعلام (فاز ۳ کامل می‌شود) ---------- */
  var CART_KEY = "masi_cart_v1";
  function readCartCount() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return 0;
      var items = JSON.parse(raw);
      if (!Array.isArray(items)) return 0;
      return items.reduce(function (n, item) {
        return n + (item && typeof item.quantity === "number" ? item.quantity : 0);
      }, 0);
    } catch (e) {
      return 0;
    }
  }

  function renderCartCount() {
    var count = readCartCount();
    var nodes = document.querySelectorAll("[data-cart-count]");
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      node.textContent = count > 0 ? String(count) : "0";
      node.classList.toggle("is-visible", count > 0);
    }
  }

  renderCartCount();
  window.addEventListener("storage", function (e) {
    if (e.key === CART_KEY) renderCartCount();
  });
  window.masiRefreshCartCount = renderCartCount;

  /* ---------- دکمه افزودن سریع (فاز ۲/۳ — اسکلت آماده) ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-quick-add]") : null;
    if (!btn) return;
    e.preventDefault();
    toast("این محصول در فاز بعدی به سبد استعلام اضافه می‌شود.", "");
  });
})();
