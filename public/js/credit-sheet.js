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

  /* ---------------- قفل اسکرول صفحه‌ی پشتی ----------------
   * JS فقط offset را جبران می‌کند؛ خود قفل در CSS است (`body.credit-sheet-open`).
   *
   * چرا offset لازم است؟ روی iOS Safari، `overflow: hidden` روی body اسکرول را
   * متوقف نمی‌کند؛ راه‌حل `position: fixed` روی body است. ولی چنین کاری body را
   * به بالای صفحه می‌چسباند و کاربر «می‌پرد» به اول صفحه. پس موقعیت فعلی را
   * منفی می‌گذاریم و هنگام بستن برمی‌گردانیم.
   */
  var scrollLockY = 0;

  /**
   * عرض اسکرول‌بار عمودی — با ناپدید شدنش محتوا ۱۰px می‌پرید.
   * در RTL اسکرول‌بار سمت چپ (inline-start) است، در LTR سمت راست (inline-end).
   */
  function scrollbarWidth() {
    return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
  }

  function lockBodyScroll() {
    scrollLockY = window.scrollY || window.pageYOffset || 0;

    // جبران عرض اسکرول‌بار تا چیدمان هنگام باز شدن نپرد
    var gutter = scrollbarWidth();
    if (gutter > 0) {
      var isRtl = (document.documentElement.getAttribute("dir") || document.dir) === "rtl";
      document.body.style[isRtl ? "paddingInlineStart" : "paddingInlineEnd"] = gutter + "px";
    }

    document.body.style.top = -scrollLockY + "px";
    document.body.classList.add("credit-sheet-open");
  }

  function unlockBodyScroll() {
    document.body.classList.remove("credit-sheet-open");
    document.body.style.top = "";
    document.body.style.paddingInlineStart = "";
    document.body.style.paddingInlineEnd = "";
    // بازگرداندن موقعیت — فقط اگر واقعاً جابه‌جا شده باشیم (از پرش بی‌مورد جلوگیری می‌کند)
    if (scrollLockY > 0) {
      // html دارای scroll-behavior:smooth است؛ بدون instant بازگردانی انیمیشن
      // ناخواسته‌ای دیده می‌شود. instant در مرورگرهای قدیمی‌تر همان auto است.
      try {
        window.scrollTo({ top: scrollLockY, left: 0, behavior: "instant" });
      } catch (err) {
        window.scrollTo(0, scrollLockY);
      }
    }
    scrollLockY = 0;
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
    lockBodyScroll();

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
    unlockBodyScroll();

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

  /* اگر صفحه از bfcache برگشت یا کاربر پیش از بستن ناوبری کرد،
     قفل نباید روی body بماند (وگرنه صفحه‌ی بعدی اسکرول نمی‌شود). */
  window.addEventListener("pageshow", function () {
    if (!isOpen() && document.body.classList.contains("credit-sheet-open")) {
      unlockBodyScroll();
    }
  });

  window.addEventListener("pagehide", function () {
    if (document.body.classList.contains("credit-sheet-open")) {
      // بدون انیمیشن/فوکوس — فقط رهاکردن قفل
      document.body.classList.remove("credit-sheet-open");
      document.body.style.top = "";
      document.body.style.paddingInlineStart = "";
      document.body.style.paddingInlineEnd = "";
    }
  });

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
