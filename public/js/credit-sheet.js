/**
 * برگه‌ی راه‌های ارتباطی سازنده — slide-up از پایین
 * -------------------------------------------------------------------------
 * محرک: جمله‌ی «ساخته شده توسط SARMAD» در فوتر (`[data-credit-open]`).
 * رفتار: باز با کلیک، بسته با ✕ / backdrop / Esc. فوکوس بعد از باز شدن روی
 * دکمه‌ی بستن و بعد از بستن به محرک برمی‌گردد. `aria-expanded` هم‌زمان
 * عوض می‌شود تا صفحه‌خوان وضعیت را بفهمد.
 *
 * وابستگی صفر — بدون کتابخانه. اگر این فایل لود نشود، برگه بسته می‌ماند و
 * لینک‌های فوتر عادی هنوز کار می‌کنند (تخریب تدریجی).
 */
(function () {
  "use strict";

  var sheet = document.getElementById("credit-sheet");
  var opener = document.querySelector("[data-credit-open]");
  if (!sheet || !opener) return;

  var panel = sheet.querySelector(".credit-sheet-panel");
  var closeButtons = sheet.querySelectorAll("[data-credit-close]");
  var lastFocused = null;
  var closeTimer = null;

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function isOpen() {
    return !sheet.hidden && sheet.classList.contains("is-open");
  }

  function open() {
    if (isOpen()) return;
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    lastFocused = document.activeElement;

    sheet.hidden = false;
    sheet.removeAttribute("inert");
    opener.setAttribute("aria-expanded", "true");
    document.body.classList.add("credit-sheet-open");

    // یک فریم صبر کن تا مرورگر [hidden] را بردارد و transition اجرا شود
    window.requestAnimationFrame(function () {
      sheet.classList.add("is-open");
    });

    // فوکوس روی دکمه‌ی بستن — الزام دسترس‌پذیری
    var closeBtn = sheet.querySelector(".credit-sheet-close");
    if (closeBtn) {
      window.requestAnimationFrame(function () {
        closeBtn.focus();
      });
    }
  }

  function close() {
    if (!isOpen()) return;

    sheet.classList.remove("is-open");
    opener.setAttribute("aria-expanded", "false");
    document.body.classList.remove("credit-sheet-open");

    var hidden = function () {
      sheet.hidden = true;
      closeTimer = null;
      // بازگشت فوکوس به محرک
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      } else {
        opener.focus();
      }
    };

    if (prefersReducedMotion()) {
      hidden();
    } else {
      // بعد از پایان transition پنهان کن تا انیمیشن دیده شود
      closeTimer = window.setTimeout(hidden, 300);
    }
  }

  /* ---------------- رویدادها ---------------- */

  opener.addEventListener("click", function (event) {
    event.preventDefault();
    open();
  });

  for (var i = 0; i < closeButtons.length; i++) {
    closeButtons[i].addEventListener("click", function (event) {
      event.preventDefault();
      close();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!isOpen()) return;

    if (event.key === "Escape" || event.key === "Esc") {
      event.preventDefault();
      close();
      return;
    }

    // تله‌ی فوکوس ساده: Tab بین عناصر قابل فوکوس داخل برگه می‌چرخد
    if (event.key === "Tab" && panel) {
      var focusable = panel.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
