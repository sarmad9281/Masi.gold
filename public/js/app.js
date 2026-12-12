/**
 * Masi.gold — app.js (phase 2)
 * Vanilla · ~zero deps · rAF-throttled · prefers-reduced-motion aware
 *  - هیرو سه‌بعدی (Tilt + پارالاکس لایه‌ها + درگ لمسی)
 *  - کارت محصول Tilt (فقط دستگاه با ماوس دقیق — موبایل بدون هزینه)
 *  - ویوور 3D صفحه محصول (درگ چرخش، پینچ زوم، دکمه‌ها)
 *  - نوار چسبان PDP، Bottom Sheet فیلتر، شیب نرم ظاهر شدن
 *  - سبد استعلام (localStorage) + بج شمارنده + Toast
 *  - فرم سفارش اختصاصی → پیام واتساپ
 */
(function () {
  "use strict";

  var RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var FINE = window.matchMedia("(pointer: fine)");
  var HOVER = window.matchMedia("(hover: hover)");
  var reduceMotion = RM.matches;

  /* دستگاه ضعیف؟ فقط برای حذف جلوه‌های تزئینی (نه تعامل اصلی).
     چرخش ۳بعدی PDP و Tilt روی موبایل‌های ۴ هسته‌ای هم روان است. */
  var LOW_END = navigator.deviceMemory && navigator.deviceMemory <= 2;

  document.documentElement.classList.add(LOW_END ? "low-end" : "high-end");

  /* ============ ابزار ============ */
  function raf(fn) {
    var id = 0;
    return function () {
      if (id) return;
      id = requestAnimationFrame(function () {
        id = 0;
        fn();
      });
    };
  }

  var FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  function toFa(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return FA_DIGITS[+d];
    });
  }

  function weightFa(soot) {
    soot = Math.trunc(soot);
    var g = Math.floor(soot / 1000);
    var s = soot % 1000;
    if (g > 0 && s > 0) return toFa(g) + " گرم و " + toFa(s) + " سوت";
    if (g > 0) return toFa(g) + " گرم";
    return toFa(s) + " سوت";
  }

  var ICONS = {
    check:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    bag:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 8.2h13l-1 11.3a1.4 1.4 0 0 1-1.4 1.3H7.9a1.4 1.4 0 0 1-1.4-1.3Z"/><path d="M9 10V7.4a3 3 0 0 1 6 0V10"/></svg>',
  };

  /* ============ Toast ============ */
  var toastEl = document.querySelector("[data-toast]");
  var toastTimer = 0;
  function toast(message, icon) {
    if (!toastEl) return;
    toastEl.innerHTML = (icon || "") + "<span></span>";
    toastEl.querySelector("span").textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2800);
  }

  /* ============ هدر: سایه اسکرول ============ */
  var header = document.querySelector("[data-header]");
  if (header) {
    var onScrollHeader = raf(function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    });
    window.addEventListener("scroll", onScrollHeader, { passive: true });
    onScrollHeader();
  }

  /* ============ هیرو سه‌بعدی ============ */
  var hero = document.querySelector("[data-hero-stage]");
  if (hero && !reduceMotion) {
    var hx = 0, hy = 0, tx = 0, ty = 0, heroRaf = 0;

    var heroApply = function () {
      heroRaf = 0;
      hx += (tx - hx) * 0.1;
      hy += (ty - hy) * 0.1;
      hero.style.setProperty("--px", hx.toFixed(2) + "px");
      hero.style.setProperty("--py", hy.toFixed(2) + "px");
      hero.style.setProperty("--rx", (-hy * 0.055).toFixed(3) + "deg");
      hero.style.setProperty("--ry", (hx * 0.06).toFixed(3) + "deg");
      if (Math.abs(tx - hx) > 0.15 || Math.abs(ty - hy) > 0.15) heroRaf = requestAnimationFrame(heroApply);
    };
    var heroKick = function () {
      if (!heroRaf) heroRaf = requestAnimationFrame(heroApply);
    };

    if (HOVER.matches && FINE.matches) {
      hero.addEventListener(
        "pointermove",
        function (e) {
          var r = hero.getBoundingClientRect();
          tx = ((e.clientX - r.left) / r.width - 0.5) * 56;
          ty = ((e.clientY - r.top) / r.height - 0.5) * 56;
          heroKick();
        },
        { passive: true }
      );
      hero.addEventListener(
        "pointerleave",
        function () {
          tx = 0;
          ty = 0;
          heroKick();
        },
        { passive: true }
      );
    }

    /* موبایل: درگ افقی محتاط (بدون بلوکه‌کردن اسکرول عمودی) */
    var hs = null;
    hero.addEventListener(
      "touchstart",
      function (e) {
        var t = e.touches[0];
        if (t) hs = { x: t.clientX, y: t.clientY };
      },
      { passive: true }
    );
    hero.addEventListener(
      "touchmove",
      function (e) {
        var t = e.touches[0];
        if (!t || !hs) return;
        var dx = t.clientX - hs.x;
        var dy = t.clientY - hs.y;
        if (Math.abs(dx) > Math.abs(dy)) {
          tx = Math.max(-40, Math.min(40, dx * 0.5));
          ty = Math.max(-24, Math.min(24, dy * 0.4));
          heroKick();
        }
      },
      { passive: true }
    );
    hero.addEventListener(
      "touchend",
      function () {
        hs = null;
        tx = 0;
        ty = 0;
        heroKick();
      },
      { passive: true }
    );
  }

  /* ============ کارت محصول Tilt ============ */
  if (HOVER.matches && FINE.matches && !reduceMotion) {
    var cards = document.querySelectorAll("[data-tilt-card]");
    for (var ci = 0; ci < cards.length; ci++) {
      (function (card) {
        var rafId = 0, cx = 0, cy = 0, tx2 = 0, ty2 = 0;
        var apply = function () {
          rafId = 0;
          cx += (tx2 - cx) * 0.16;
          cy += (ty2 - cy) * 0.16;
          card.style.setProperty("--tilt-x", (-cy).toFixed(2) + "deg");
          card.style.setProperty("--tilt-y", cx.toFixed(2) + "deg");
          if (Math.abs(tx2 - cx) > 0.08 || Math.abs(ty2 - cy) > 0.08) rafId = requestAnimationFrame(apply);
        };
        var kick = function () {
          if (!rafId) rafId = requestAnimationFrame(apply);
        };
        card.addEventListener(
          "pointermove",
          function (e) {
            var r = card.getBoundingClientRect();
            tx2 = ((e.clientX - r.left) / r.width - 0.5) * 7;
            ty2 = ((e.clientY - r.top) / r.height - 0.5) * 7;
            kick();
          },
          { passive: true }
        );
        card.addEventListener(
          "pointerleave",
          function () {
            tx2 = 0;
            ty2 = 0;
            kick();
          },
          { passive: true }
        );
      })(cards[ci]);
    }
  }

  /* ============ ویوور 3D صفحه محصول ============ */
  var viewer = document.querySelector("[data-pdp-viewer]");
  if (viewer) {
    var img = viewer.querySelector("[data-pdp-image]");
    var rotY = 0, rotX = 0, zoom = 1, vx = 0, vy = 0, vraf = 0;

    var vApply = function () {
      vraf = 0;
      rotY += (vy - rotY) * 0.14;
      rotX += (vx - rotX) * 0.14;
      viewer.style.setProperty("--rot-y", rotY.toFixed(2) + "deg");
      viewer.style.setProperty("--rot-x", rotX.toFixed(2) + "deg");
      viewer.style.setProperty("--zoom", zoom.toFixed(3));
      if (Math.abs(vy - rotY) > 0.1 || Math.abs(vx - rotX) > 0.1) vraf = requestAnimationFrame(vApply);
    };
    var vKick = function () {
      if (!vraf) vraf = requestAnimationFrame(vApply);
    };

    var dragging = false, startX = 0, startY = 0, baseY = 0, baseX = 0, pinchDist = 0, startZoom = 1;

    function dist(touches) {
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    if (!reduceMotion) {
      viewer.addEventListener("pointerdown", function (e) {
        if (e.target.closest("button, a")) return;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        baseY = vy;
        baseX = vx;
        viewer.classList.add("is-touched");
        viewer.setPointerCapture && viewer.setPointerCapture(e.pointerId);
      });

      viewer.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        vy = baseY + (e.clientX - startX) * 0.45;
        vx = Math.max(-22, Math.min(22, baseX - (e.clientY - startY) * 0.22));
        /* محدودیت واقع‌گرایانه: چرخش کامل آزاد نیست، حس «بررسی» میدهد */
        vy = Math.max(-46, Math.min(46, vy));
        vKick();
      });

      var endDrag = function () {
        if (!dragging) return;
        dragging = false;
        vx = 0;
        vKick();
      };
      viewer.addEventListener("pointerup", endDrag);
      viewer.addEventListener("pointercancel", endDrag);
      viewer.addEventListener("pointerleave", endDrag);

      /* پینچ */
      viewer.addEventListener(
        "touchstart",
        function (e) {
          if (e.touches.length === 2) {
            pinchDist = dist(e.touches);
            startZoom = zoom;
            dragging = false;
            viewer.classList.add("is-touched");
          }
        },
        { passive: true }
      );
      viewer.addEventListener(
        "touchmove",
        function (e) {
          if (e.touches.length === 2 && pinchDist > 0) {
            var d = dist(e.touches);
            zoom = Math.max(0.75, Math.min(2.1, startZoom * (d / pinchDist)));
            vKick();
          }
        },
        { passive: true }
      );
      viewer.addEventListener(
        "touchend",
        function (e) {
          if (e.touches.length < 2) pinchDist = 0;
        },
        { passive: true }
      );
    }

    var zoomIn = viewer.querySelector('[data-viewer-zoom="in"]');
    var zoomOut = viewer.querySelector('[data-viewer-zoom="out"]');
    var reset = viewer.querySelector("[data-viewer-reset]");
    if (zoomIn)
      zoomIn.addEventListener("click", function () {
        zoom = Math.min(2.1, zoom + 0.25);
        vKick();
      });
    if (zoomOut)
      zoomOut.addEventListener("click", function () {
        zoom = Math.max(0.75, zoom - 0.25);
        vKick();
      });
    if (reset)
      reset.addEventListener("click", function () {
        vy = 0;
        vx = 0;
        zoom = 1;
        vKick();
      });

    /* گالری کوچک */
    var thumbs = viewer.parentElement.querySelectorAll("[data-thumb]");
    for (var ti = 0; ti < thumbs.length; ti++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          if (!img) return;
          img.src = btn.getAttribute("data-full-src");
          var ss = btn.getAttribute("data-full-srcset");
          if (ss) img.srcset = ss;
          for (var k = 0; k < thumbs.length; k++) thumbs[k].classList.remove("is-active");
          btn.classList.add("is-active");
          vy = 0;
          vx = 0;
          zoom = 1;
          vKick();
        });
      })(thumbs[ti]);
    }
  }

  /* ============ نوار چسبان PDP ============ */
  var sticky = document.querySelector("[data-pdp-sticky]");
  if (sticky) {
    var sentinel = document.querySelector(".pdp-buy");
    if (sentinel && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          var visible = entries[0].isIntersecting;
          sticky.classList.toggle("is-visible", !visible);
        },
        { rootMargin: "-40% 0px -20% 0px" }
      );
      io.observe(sentinel);
    }
  }

  /* ============ استپر تعداد ============ */
  var steppers = document.querySelectorAll("[data-stepper]");
  for (var si = 0; si < steppers.length; si++) {
    (function (st) {
      var valEl = st.querySelector("[data-step-value]");
      var qty = 1;
      function render() {
        if (valEl) valEl.textContent = toFa(qty);
        st.setAttribute("data-qty", String(qty));
      }
      st.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-step]");
        if (!btn) return;
        qty = Math.max(1, Math.min(20, qty + Number(btn.getAttribute("data-step"))));
        render();
      });
      render();
    })(steppers[si]);
  }

  /* ============ Bottom Sheet ============ */
  var sheetOpeners = document.querySelectorAll("[data-sheet-open]");
  var sheets = document.querySelectorAll("[data-sheet]");
  var lastFocus = null;

  function openSheet(sheet) {
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.classList.add("is-open");
    document.body.style.overflow = "hidden";
    var f = sheet.querySelector("button, a, [tabindex]");
    if (f) f.focus({ preventScroll: true });
  }

  function closeSheet(sheet) {
    if (!sheet) return;
    sheet.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  for (var oi = 0; oi < sheetOpeners.length; oi++) {
    (function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-sheet-open");
        openSheet(id ? document.getElementById(id) : null);
      });
    })(sheetOpeners[oi]);
  }

  for (var shi = 0; shi < sheets.length; shi++) {
    (function (sheet) {
      sheet.addEventListener("click", function (e) {
        if (e.target.closest("[data-sheet-close]")) {
          /* لینک‌ها باید ابتدا ناوبری کنند */
          var link = e.target.closest("a");
          if (link) return;
          closeSheet(sheet);
        }
      });
      sheet.addEventListener("click", function (e) {
        var link = e.target.closest("[data-sheet-close]");
        if (link && link.tagName === "A") closeSheet(sheet);
      });
    })(sheets[shi]);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].classList.contains("is-open")) closeSheet(sheets[i]);
      }
    }
  });

  /* ============ جستجوی زنده ============ */
  var liveSearch = document.querySelector("[data-live-search]");
  if (liveSearch) {
    var input = liveSearch.querySelector('input[name="search"]');
    if (input) {
      var timer = 0;
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          var v = input.value.trim();
          /* با تغییر جستجو، فیلترهای دیگر حفظ می‌شوند */
          var params = new URLSearchParams();
          if (v) params.set("search", v);
          liveSearch.querySelectorAll('input[type="hidden"]').forEach(function (h) {
            params.set(h.name, h.value);
          });
          var qs = params.toString();
          window.location.assign(qs ? "/shop?" + qs : "/shop");
        }, 650);
      });
    }
  }

  /* ============ سبد استعلام (localStorage) ============ */
  var CART_KEY = "masi_cart_v1";

  function readCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      var items = JSON.parse(raw);
      return Array.isArray(items) ? items : [];
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent("masi:cart", { detail: { items: items } }));
    } catch (e) {
      toast("ذخیره‌ی سبد در این مرورگر ممکن نشد.");
    }
  }

  function cartCount(items) {
    return (items || readCart()).reduce(function (n, it) {
      return n + (it && typeof it.quantity === "number" ? it.quantity : 0);
    }, 0);
  }

  function renderCartCount(items) {
    var count = cartCount(items);
    var nodes = document.querySelectorAll("[data-cart-count]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = toFa(count);
      nodes[i].classList.toggle("is-visible", count > 0);
    }
  }

  function addToCart(payload) {
    var items = readCart();
    var existing = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i].slug === payload.slug) {
        existing = items[i];
        break;
      }
    }
    if (existing) {
      existing.quantity = Math.min(99, (existing.quantity || 1) + payload.quantity);
    } else {
      items.push({
        productId: payload.productId || null,
        slug: payload.slug,
        title: payload.title,
        weightSoot: Math.trunc(payload.weightSoot),
        image: payload.image || "",
        alt: payload.alt || payload.title,
        quantity: payload.quantity || 1,
      });
    }
    writeCart(items);
    renderCartCount(items);
    toast("به سبد استعلام اضافه شد · " + weightFa(payload.weightSoot) + " × " + toFa(payload.quantity || 1), ICONS.check);
  }

  renderCartCount();
  window.addEventListener("storage", function (e) {
    if (e.key === CART_KEY) renderCartCount();
  });
  window.masiCart = { read: readCart, write: writeCart, add: addToCart, count: cartCount, weightFa: weightFa, toFa: toFa };
  window.masiToast = toast;

  /* دکمه افزودن سریع (کارت و PDP) */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-quick-add]") : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    var qty = 1;
    var withQty = btn.getAttribute("data-with-qty");
    if (withQty) {
      var st = document.querySelector("[data-stepper]");
      var v = st ? Number(st.getAttribute("data-qty") || "1") : 1;
      qty = Math.max(1, Math.min(20, v));
    }

    addToCart({
      slug: btn.getAttribute("data-slug") || "",
      title: btn.getAttribute("data-title") || "",
      weightSoot: Number(btn.getAttribute("data-weight") || "0"),
      image: btn.getAttribute("data-image") || "",
      alt: btn.getAttribute("data-alt") || "",
      quantity: qty,
    });
  });

  /* ============ فرم سفارش اختصاصی → واتساپ ============ */
  var coForm = document.querySelector("[data-custom-order]");
  if (coForm) {
    coForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(coForm);
      var name = String(fd.get("name") || "").trim();
      var phone = String(fd.get("phone") || "").trim();
      var design = String(fd.get("design") || "").trim();
      var grams = String(fd.get("grams") || "").trim();
      var soot = String(fd.get("soot") || "").trim();
      var note = String(fd.get("note") || "").trim();

      if (!name || !phone) {
        toast("نام و شماره تماس را کامل کنید.");
        return;
      }

      var lines = ["سلام، وقت بخیر.", "درخواست سفارش اختصاصی دارم:", ""];
      lines.push("نام: " + name);
      lines.push("شماره تماس: " + phone);
      if (design) lines.push("طرح مدنظر: " + design);
      if (grams || soot) {
        var g = Number(grams || 0);
        var s = Number(soot || 0);
        if (Number.isFinite(g) && Number.isFinite(s) && (g > 0 || s > 0)) {
          lines.push("وزن تقریبی: " + weightFa(Math.trunc(g) * 1000 + Math.trunc(s)));
        }
      }
      if (note) lines.push("توضیحات: " + note);

      var msg = lines.join("\n");
      var number = coForm.getAttribute("data-wa-number") || "";
      var ok = /^\d{8,15}$/.test(number);

      if (ok) {
        window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      } else {
        /* شماره تنظیم نشده: متن را کپی کن و به صفحه تماس راهنمایی کن */
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(
            function () {
              toast("متن سفارش کپی شد. در واتساپ برای ما بفرستید.");
            },
            function () {
              toast("پیام شما آماده است؛ از صفحه تماس در واتساپ ارسال کنید.");
            }
          );
        }
      }
    });
  }

  /* ============ ظاهر شدن نرم بخش‌ها ============ */
  if (!reduceMotion && "IntersectionObserver" in window && !LOW_END) {
    var reveals = document.querySelectorAll(".reveal");
    if (reveals.length) {
      var rio = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("is-in");
              rio.unobserve(en.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
      );
      for (var rj = 0; rj < reveals.length; rj++) rio.observe(reveals[rj]);
    }
  } else {
    var rs = document.querySelectorAll(".reveal");
    for (var rk = 0; rk < rs.length; rk++) rs[rk].classList.add("is-in");
  }


  /* ============ صفحه‌ی سبد (رندر از localStorage) ============ */
  (function cartPage() {
    var root = document.querySelector("[data-cart-root]");
    if (!root) return;
    var emptyBox = document.querySelector("[data-cart-empty]");
    var summary = document.querySelector("[data-cart-summary]");
    var tpl = document.getElementById("cart-item-tpl");
    var waBtn = document.querySelector("[data-cart-wa]");
    var waNumber = (document.body.getAttribute("data-wa-number") || "").replace(/[^\d]/g, "");

    function moneyFree(n) {
      return toFa(n);
    }

    function cartMessage(items) {
      var lines = ["سلام، وقت بخیر.", "از سایت Masi.gold این محصولات را برای استعلام قیمت انتخاب کرده‌ام:", ""];
      items.forEach(function (it, i) {
        lines.push(
          toFa(i + 1) + ". " + it.title + " — وزن: " + weightFa(it.weightSoot) + " — تعداد: " + toFa(it.quantity)
        );
      });
      lines.push("");
      lines.push("لطفاً قیمت روز و شرایط ارسال را اعلام بفرمایید.");
      return lines.join("\n");
    }

    function render() {
      var items = readCart();
      root.innerHTML = "";

      if (!items.length) {
        root.hidden = true;
        if (emptyBox) emptyBox.hidden = false;
        if (summary) summary.hidden = true;
        return;
      }

      if (emptyBox) emptyBox.hidden = true;
      root.hidden = false;
      if (summary) summary.hidden = false;

      items.forEach(function (it, index) {
        var node = tpl.content.firstElementChild.cloneNode(true);

        var link = node.querySelector("[data-item-link]");
        var img = node.querySelector("[data-item-img]");
        var titleEl = node.querySelector("[data-item-title]");
        var weightEl = node.querySelector("[data-item-weight]");
        var qtyEl = node.querySelector("[data-item-qty]");

        link.href = "/products/" + it.slug;
        titleEl.href = "/products/" + it.slug;
        titleEl.textContent = it.title;
        weightEl.textContent = weightFa(it.weightSoot);
        qtyEl.textContent = toFa(it.quantity);

        if (it.image) {
          var base = it.image.replace(/\/01$/, "/01");
          img.src = base + "-400.webp";
          img.srcset = base + "-400.webp 400w, " + base + "-800.webp 800w";
          img.sizes = "96px";
          img.alt = it.alt || it.title;
        } else {
          img.remove();
          link.style.background = "var(--g-gold-metal)";
        }

        node.querySelector("[data-item-minus]").addEventListener("click", function () {
          var arr = readCart();
          arr[index].quantity = Math.max(1, arr[index].quantity - 1);
          writeCart(arr);
          render();
          renderCartCount(arr);
        });

        node.querySelector("[data-item-plus]").addEventListener("click", function () {
          var arr = readCart();
          arr[index].quantity = Math.min(20, arr[index].quantity + 1);
          writeCart(arr);
          render();
          renderCartCount(arr);
        });

        node.querySelector("[data-item-remove]").addEventListener("click", function () {
          var arr = readCart();
          var removed = arr.splice(index, 1)[0];
          writeCart(arr);
          render();
          renderCartCount(arr);
          if (removed) toast("«" + removed.title + "» از سبد حذف شد.");
        });

        root.appendChild(node);
      });

      var totalQty = items.reduce(function (n, it) {
        return n + it.quantity;
      }, 0);
      var totalNode = document.querySelector("[data-cart-total-qty]");
      if (totalNode) totalNode.textContent = moneyFree(totalQty);

      /* لینک واتساپ: با شماره تنظیم‌شده پیام آماده، بدون شماره → صفحه تماس */
      if (waBtn) {
        if (waNumber) {
          waBtn.href = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(cartMessage(items));
          waBtn.target = "_blank";
          waBtn.rel = "noopener";
        } else {
          waBtn.href = "/contact";
        }
      }
    }

    var clearBtn = document.querySelector("[data-cart-clear]");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!readCart().length) return;
        writeCart([]);
        render();
        renderCartCount([]);
        toast("سبد استعلام پاک شد.");
      });
    }

    render();
    window.addEventListener("masi:cart", render);
  })();

  /* پیام واتساپ برای دکمه‌ی سبد در هدر/فهرست: شماره از متغیر سراسری صفحه */
  (function cartLinks() {
    var num = (document.body.getAttribute("data-wa-number") || "").replace(/[^\d]/g, "");
    if (!num) return;
    /* دکمه‌های واتساپ که به /contact اشاره می‌کنند و شماره داریم */
    var links = document.querySelectorAll('a[href="/contact"][data-wa-fallback]');
    for (var i = 0; i < links.length; i++) {
      links[i].href = "https://wa.me/" + num;
      links[i].target = "_blank";
      links[i].rel = "noopener";
    }
  })();

  window.masiRefreshCartCount = renderCartCount;
})();
