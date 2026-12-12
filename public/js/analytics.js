/**
 * Masi.gold — رویداد‌نگاری first-party
 * -------------------------------------------------------------------------
 * سه رویداد، بدون هیچ داده‌ی شخصی:
 *   • view          — بازدید صفحه (یک‌بار در هر بارگذاری)
 *   • product_view  — بازدید صفحه محصول (با productId)
 *   • inquiry_click — کلیک روی هر دکمه‌ی استعلام/واتساپ
 *
 * انتقال با navigator.sendBeacon (سازگار با بستن صفحه) و fallback به fetch
 * با keepalive. شکست ارسال هرگز به کاربر نشان داده نمی‌شود.
 */
(function () {
  "use strict";

  if (!window.fetch && !navigator.sendBeacon) return;

  var ENDPOINT = "/api/events";
  var path = window.location.pathname;
  var body = document.body;

  function send(payload) {
    var json;
    try {
      json = JSON.stringify(payload);
    } catch (error) {
      return;
    }

    // sendBeacon + text/plain: ساده‌ترین مسیر بدون preflight
    if (navigator.sendBeacon) {
      try {
        var blob = new Blob([json], { type: "text/plain;charset=UTF-8" });
        if (navigator.sendBeacon(ENDPOINT, blob)) return;
      } catch (error) {
        /* fallback به fetch */
      }
    }

    try {
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: json,
        keepalive: true,
        credentials: "omit",
        mode: "same-origin",
      }).catch(function () {});
    } catch (error) {
      /* عمداً بی‌صدا */
    }
  }

  /* ---------------- بازدید صفحه ---------------- */

  // صفحه‌های پنل و API را نشمار
  var isPrivate =
    path.indexOf("/admin") === 0 ||
    path.indexOf("/owner") === 0 ||
    path.indexOf("/api/") === 0 ||
    path.indexOf("/status") === 0;

  if (!isPrivate) {
    var productMatch = /^\/products\/([^\/]+)\/?$/.exec(path);
    var productId = Number(body && body.getAttribute("data-product-id")) || 0;

    // productId در صفحه محصول از JSON-LD یا لینک سبد استخراج می‌شود؛
    // برای سادگی، اگر در DOM نبود فقط مسیر ثبت می‌شود و سرور عنوان را نگه می‌دارد
    if (!productId) {
      var metaProduct = document.querySelector('meta[name="product-id"]');
      if (metaProduct) productId = Number(metaProduct.getAttribute("content")) || 0;
    }

    if (productMatch) {
      send({
        kind: "product_view",
        path: path,
        productId: productId || undefined,
      });
    } else {
      send({ kind: "view", path: path });
    }
  }

  /* ---------------- کلیک استعلام ---------------- */

  var pageProductId = Number(body && body.getAttribute("data-product-id")) || 0;

  function productIdNear(element) {
    // نزدیک‌ترین والد با data-product-id — شامل خود <body> (صفحه‌ی محصول)
    var node = element;
    while (node && node.nodeType === 1) {
      var value = Number(node.getAttribute && node.getAttribute("data-product-id"));
      if (value > 0) return value;
      node = node.parentElement;
    }
    return pageProductId;
  }

  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      // هر لینک/دکمه‌ای که به واتساپ یا صفحه تماس می‌رود
      var trigger = target.closest(
        '[data-inquiry-cta], a[href*="wa.me"], .pdp-wa, [data-cart-wa], button[data-wa]'
      );
      if (!trigger) return;

      var id = productIdNear(trigger);
      send({
        kind: "inquiry_click",
        path: path,
        productId: id || undefined,
      });
    },
    { capture: true, passive: true }
  );
})();
