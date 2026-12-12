/** Masi.gold — تعامل سبک صفحه ورود پنل */
(function () {
  "use strict";

  var toggle = document.querySelector("[data-password-toggle]");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var wrap = toggle.parentElement;
      var input = wrap && wrap.querySelector("input");
      if (!input) return;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute("aria-label", show ? "مخفی کردن رمز" : "نمایش رمز");
    });
  }

  // فرم در حال ارسال: دکمه را قفل کن تا ارسال دوباره رخ ندهد
  var form = document.querySelector(".admin-login-form");
  if (form) {
    form.addEventListener("submit", function () {
      var button = form.querySelector('button[type="submit"]');
      if (button) {
        button.disabled = true;
        button.textContent = "در حال بررسی…";
      }
      // اگر پاسخ سرور خطا بود، صفحه دوباره بارگذاری می‌شود؛ برای اطمینان:
      window.setTimeout(function () {
        if (button) {
          button.disabled = false;
          button.textContent = button.getAttribute("data-label") || "ورود";
        }
      }, 9000);
    });
  }
})();
