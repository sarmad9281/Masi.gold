/**
 * Masi.gold — کلاینت پنل‌های مدیریت
 * -------------------------------------------------------------------------
 * بدون وابستگی · بدون فریم‌ورک · first-party
 *  - نوار پیشرفت بارگذاری فرم (جلوگیری از ارسال دوباره)
 *  - تأیید حذف (dialog بومی + تأیید دوباره‌ی متنی برای محصول)
 *  - توست سراسری
 *  - دکمه‌ی toggle نمایش رمز
 *  - باز/بسته کردن پنل‌های جمع‌شو
 *  - جابه‌جایی آرام اسکرول سایدبار روی صفحه‌های بلند
 */
(function () {
  "use strict";

  /* ---------------- توست ---------------- */
  var toastEl = document.querySelector("[data-toast]");
  var toastTimer = 0;

  function toast(message, kind) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = "toast admin-toast is-visible" + (kind ? " is-" + kind : "");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 3200);
  }

  window.adminToast = toast;

  /* ---------------- تأیید حذف ---------------- */
  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-confirm]");
    if (!trigger) return;
    var message = trigger.getAttribute("data-confirm") || "مطمئن هستید؟";
    if (!window.confirm(message)) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  /* ---------------- ارسال فرم: قفل دکمه ---------------- */
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.getAttribute("data-no-lock") !== null) return;
    if (event.defaultPrevented) return;

    var submitter = event.submitter;
    if (submitter instanceof HTMLButtonElement) {
      submitter.setAttribute("data-busy", "1");
      submitter.disabled = true;
      var label = submitter.textContent;
      submitter.textContent = "لطفاً صبر کنید…";
      // اگر ناوبری انجام نشد (خطای اعتبارسنجی سمت مرورگر) دکمه را برگردان
      window.setTimeout(function () {
        submitter.disabled = false;
        submitter.removeAttribute("data-busy");
        submitter.textContent = label;
      }, 8000);
    }
  });

  /* ---------------- نمایش/مخفی رمز ---------------- */
  document.addEventListener("click", function (event) {
    var toggle = event.target.closest("[data-password-toggle]");
    if (!toggle) return;
    var wrap = toggle.parentElement;
    var input = wrap && wrap.querySelector("input");
    if (!input) return;
    var isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    toggle.setAttribute("aria-label", isPassword ? "مخفی کردن رمز" : "نمایش رمز");
    toggle.classList.toggle("is-active", isPassword);
  });

  /* ---------------- پیش‌نمایش زنده وزن ---------------- */
  var FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

  function toFa(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return FA_DIGITS[Number(d)];
    });
  }

  function formatWeight(totalSoot) {
    if (!Number.isFinite(totalSoot) || totalSoot <= 0) return "—";
    var grams = Math.floor(totalSoot / 1000);
    var soot = totalSoot % 1000;
    if (grams > 0 && soot > 0) return toFa(grams) + " گرم و " + toFa(soot) + " سوت";
    if (grams > 0) return toFa(grams) + " گرم";
    return toFa(soot) + " سوت";
  }

  function normaliseDigits(value) {
    return String(value)
      .replace(/[\u06F0-\u06F9]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06f0);
      })
      .replace(/[\u0660-\u0669]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[^\d]/g, "");
  }

  function bindWeightPreview() {
    var groups = document.querySelectorAll("[data-weight-group]");
    for (var i = 0; i < groups.length; i++) {
      (function (group) {
        var gramsInput = group.querySelector("[data-weight-grams]");
        var sootInput = group.querySelector("[data-weight-soot]");
        var preview = group.querySelector("[data-weight-preview]");
        var valueEl = group.querySelector("[data-weight-value]");
        var sootEl = group.querySelector("[data-weight-total]");
        if (!gramsInput || !sootInput || !valueEl) return;

        function update() {
          var grams = Number(normaliseDigits(gramsInput.value) || "0");
          var soot = Number(normaliseDigits(sootInput.value) || "0");

          // سوت هرگز بیشتر از ۹۹۹ معنا ندارد — به کاربر بازخورد بدهیم
          var invalid = soot > 999 || grams < 0 || soot < 0;
          if (preview) preview.classList.toggle("is-invalid", invalid);

          if (invalid) {
            valueEl.textContent = "سوت باید بین ۰ تا ۹۹۹ باشد";
            if (sootEl) sootEl.textContent = "";
            return;
          }

          var total = grams * 1000 + soot;
          valueEl.textContent = total > 0 ? formatWeight(total) : "وزن را وارد کنید";
          if (sootEl) sootEl.textContent = total > 0 ? "مجموع: " + toFa(total) + " سوت" : "";
        }

        gramsInput.addEventListener("input", update);
        sootInput.addEventListener("input", update);
        update();
      })(groups[i]);
    }
  }

  /* ---------------- اسلاگ خودکار از عنوان ---------------- */
  function bindSlugAutofill() {
    var titleInput = document.querySelector("[data-title-input]");
    var slugInput = document.querySelector("[data-slug-input]");
    if (!titleInput || !slugInput) return;
    if (slugInput.getAttribute("data-slug-locked") === "1") return;

    var touched = false;
    slugInput.addEventListener("input", function () {
      touched = true;
    });

    titleInput.addEventListener("input", function () {
      if (touched) return;
      // اینجا فقط پیشنهاد می‌دهیم؛ یکتاسازی نهایی سمت سرور انجام می‌شود
      var slug = String(titleInput.value)
        .trim()
        .toLowerCase()
        .replace(/[\u200c\u200f\u200e]/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/-{2,}/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);
      slugInput.value = slug;
    });
  }

  /* ---------------- بستن خودکار پیام‌ها ---------------- */
  function bindDismissibleAlerts() {
    var alerts = document.querySelectorAll("[data-dismissible]");
    for (var i = 0; i < alerts.length; i++) {
      (function (alertEl) {
        window.setTimeout(function () {
          alertEl.style.transition = "opacity .5s ease";
          alertEl.style.opacity = "0";
          window.setTimeout(function () {
            alertEl.remove();
          }, 520);
        }, 6000);
      })(alerts[i]);
    }
  }

  /* ---------------- تازه‌سازی توکن CSRF فرم‌ها ---------------- */
  /* (توکن سمت سرور در فرم‌ها جاسازی می‌شود؛ اینجا فقط اطمینان از ارسال درست) */

  /* ---------------- پیش‌نمایش عکس انتخابی (اختیاری، بدون تغییر فایل) ---------------- */
  /* فایل فقط برای نمایش در مرورگر با URL.createObjectURL خوانده می‌شود؛
     همان بایت‌ها به سرور می‌رود — هیچ crop/resize/compressی اینجا نیست. */
  function bindUploadPreview() {
    var input = document.getElementById("new_image_file");
    var preview = document.querySelector("[data-upload-preview]");
    if (!input || !preview) return;

    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) {
        preview.hidden = true;
        preview.removeAttribute("src");
        return;
      }
      if (preview.dataset.objectUrl) {
        URL.revokeObjectURL(preview.dataset.objectUrl);
      }
      var url = URL.createObjectURL(file);
      preview.dataset.objectUrl = url;
      preview.src = url;
      preview.alt = "پیش‌نمایش عکس انتخاب‌شده";
      preview.hidden = false;
    });

    window.addEventListener("pagehide", function () {
      if (preview.dataset.objectUrl) URL.revokeObjectURL(preview.dataset.objectUrl);
    });
  }

  function init() {
    bindWeightPreview();
    bindSlugAutofill();
    bindUploadPreview();
    bindDismissibleAlerts();

    // با هر بازگشت از bfcache، دکمه‌های قفل‌شده آزاد شوند
    window.addEventListener("pageshow", function () {
      var busy = document.querySelectorAll("[data-busy]");
      for (var i = 0; i < busy.length; i++) {
        busy[i].disabled = false;
        busy[i].removeAttribute("data-busy");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // برای فرم‌های زنده‌ی صفحه محصول
  window.masiAdminWeight = { format: formatWeight, toFa: toFa, normaliseDigits: normaliseDigits };
})();
