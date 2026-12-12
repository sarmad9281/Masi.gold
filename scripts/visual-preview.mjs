/**
 * visual-preview.mjs — رندر تصویری صفحه برای بررسی طراحی بدون مرورگر
 * خروجی: docs/preview-mobile.png و docs/preview-desktop.png
 *
 * این اسکریپت شبیه‌سازی سبک از ترکیب‌بندی صفحه است (SVG + فونت‌های واقعی سایت).
 * هدف: تأیید بصری توکن‌ها، تایپوگرافی فارسی، RTL و سلسله‌مراتب — نه اسکرین‌شات DOM.
 */
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatWeightFa } from "../src/lib/weight.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT = join(ROOT, "docs");

const C = {
  cream: "#FAF7F2",
  ivory: "#FFFDF8",
  gold: "#C9A86A",
  goldDeep: "#B08F4F",
  goldSoft: "#E8D9B8",
  ink: "#1C1B18",
  ink70: "#4C4A44",
  ink50: "#78756D",
  line: "#EBE4D8",
};

const vaz = readFileSync(join(ROOT, "public/fonts/Vazirmatn-Variable.woff2")).toString("base64");
const est = readFileSync(join(ROOT, "public/fonts/Estedad-Variable.woff2")).toString("base64");

const FONTS = `
<defs><style>
@font-face{font-family:Vaz;src:url(data:font/woff2;base64,${vaz}) format('woff2');}
@font-face{font-family:Est;src:url(data:font/woff2;base64,${est}) format('woff2');}
</style></defs>`;

const gradientDefs = `
<defs>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#CFAE72"/><stop offset="1" stop-color="#B9965A"/>
  </linearGradient>
  <linearGradient id="silk" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F6EFE2"/><stop offset=".6" stop-color="#EADBC0"/><stop offset="1" stop-color="#E2CFAE"/>
  </linearGradient>
  <radialGradient id="plaque" cx="32%" cy="26%" r="80%">
    <stop offset="0" stop-color="#FFF9EA"/><stop offset=".18" stop-color="#F2E2B8"/>
    <stop offset=".45" stop-color="#D9BC7F"/><stop offset=".75" stop-color="#B9965A"/><stop offset="1" stop-color="#8F6F35"/>
  </radialGradient>
  <radialGradient id="bgGlow" cx="80%" cy="8%" r="70%">
    <stop offset="0" stop-color="#C9A86A" stop-opacity=".16"/><stop offset="1" stop-color="#C9A86A" stop-opacity="0"/>
  </radialGradient>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
    <feGaussianBlur stdDeviation="14"/>
  </filter>
  <filter id="soft2" x="-60%" y="-60%" width="220%" height="220%">
    <feGaussianBlur stdDeviation="26"/>
  </filter>
</defs>`;

function plaque(cx, cy, r, letter = "M", rotate = 0) {
  return `
  <g transform="translate(${cx} ${cy}) rotate(${rotate})">
    <ellipse cx="6" cy="${r * 0.9}" rx="${r * 0.95}" ry="${r * 0.24}" fill="#8F6F35" opacity=".22" filter="url(#soft)"/>
    <circle r="${r}" fill="url(#plaque)"/>
    <circle r="${r * 0.86}" fill="none" stroke="#FFFDF8" stroke-opacity=".55" stroke-width="${r * 0.022}"/>
    <text y="${r * 0.28}" font-family="Est" font-weight="800" font-size="${r * 0.85}" fill="#FFFBF0" fill-opacity=".95" text-anchor="middle">${letter}</text>
  </g>`;
}

/* ---------------- موبایل ۳۹۰ ---------------- */
function mobileSVG() {
  const W = 390;
  const H = 1680;
  const gut = 20;
  const cardW = (W - gut * 2 - 12) / 2;
  const products = [
    { t: "پلاک قلب", w: 1750, c: "پلاک" },
    { t: "پلاک خط", w: 2000, c: "پلاک" },
  ];

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${FONTS}${gradientDefs}
  <rect width="${W}" height="${H}" fill="${C.cream}"/>
  <rect width="${W}" height="${H}" fill="url(#bgGlow)"/>

  <!-- header -->
  <rect width="${W}" height="64" fill="${C.cream}" fill-opacity=".92"/>
  <line x1="0" y1="64" x2="${W}" y2="64" stroke="${C.line}"/>
  <g transform="translate(${gut + 18} 32)">
    <circle r="18" fill="url(#gold)"/>
    <text y="6" font-family="Est" font-weight="800" font-size="17" fill="#FFFDF8" text-anchor="middle">M</text>
  </g>
  <text x="${gut + 46}" y="30" font-family="Est" font-weight="800" font-size="17" fill="${C.ink}">Masi.gold</text>
  <text x="${gut + 46}" y="45" font-family="Vaz" font-size="7.5" letter-spacing="2.6" fill="${C.ink50}">GOLD · PLAQUES</text>
  <g transform="translate(${W - gut - 16} 32)">
    <rect x="-16" y="-16" width="32" height="32" rx="16" fill="${C.ivory}" stroke="${C.line}"/>
    <path d="M-5 4v-7h10v7M-7 4h14" stroke="${C.ink}" stroke-width="1.4" fill="none" stroke-linejoin="round"/>
  </g>

  <!-- eyebrow -->
  <text x="${W - gut}" y="104" font-family="Vaz" font-size="11" fill="${C.goldDeep}" text-anchor="end">پیش‌نمایش فاز ۱ — زیرساخت و پایه</text>
  <!-- title -->
  <text x="${W - gut}" y="152" font-family="Est" font-weight="800" font-size="34" fill="${C.ink}" text-anchor="end">درخششِ ظریف،</text>
  <text x="${W - gut}" y="196" font-family="Est" font-weight="800" font-size="34" fill="${C.ink}" text-anchor="end">ماندگار در دستانِ تو</text>
  <!-- lead -->
  <text x="${W - gut}" y="228" font-family="Vaz" font-size="12.5" fill="${C.ink70}" text-anchor="end">خانه‌ی پلاک‌های طلا با اجرت دست‌ساز</text>
  <text x="${W - gut}" y="248" font-family="Vaz" font-size="12.5" fill="${C.ink70}" text-anchor="end">و اصالت ایرانی. قیمت روز در واتساپ.</text>

  <!-- CTA -->
  <g transform="translate(${gut} 272)">
    <rect width="${(W - gut * 2) / 2 - 5}" height="46" rx="23" fill="url(#gold)"/>
    <text x="${((W - gut * 2) / 2 - 5) / 2}" y="29" font-family="Vaz" font-weight="600" font-size="13" fill="#FFFDF8" text-anchor="middle">مشاهده کالکشن</text>
    <rect x="${(W - gut * 2) / 2 + 5}" width="${(W - gut * 2) / 2 - 5}" height="46" rx="23" fill="${C.ivory}" stroke="${C.goldSoft}"/>
    <text x="${(W - gut * 2) / 2 + 5 + ((W - gut * 2) / 2 - 5) / 2}" y="29" font-family="Vaz" font-weight="600" font-size="13" fill="${C.ink}" text-anchor="middle">گفت‌وگو در واتساپ</text>
  </g>

  <!-- hero stage -->
  <g transform="translate(${W / 2} 600)">
    <radialGradient id="stageBg" cx="50%" cy="50%" r="60%">
      <stop offset="0" stop-color="#C9A86A" stop-opacity=".18"/><stop offset="1" stop-color="#C9A86A" stop-opacity="0"/>
    </radialGradient>
    <ellipse rx="190" ry="180" fill="url(#stageBg)"/>
    <rect x="-160" y="-150" width="330" height="290" rx="30" fill="url(#silk)" filter="url(#soft2)" opacity=".9"/>
    <rect x="-160" y="-150" width="330" height="290" rx="30" fill="url(#silk)"/>
    <rect x="-146" y="-136" width="300" height="260" rx="26" fill="none" stroke="${C.goldDeep}" stroke-opacity=".4"/>
    ${plaque(0, -6, 74, "M")}
    <!-- glass tag -->
    <g transform="translate(-152 96)">
      <rect width="150" height="34" rx="17" fill="${C.ivory}" fill-opacity=".88" stroke="#FFFFFF" stroke-opacity=".8"/>
      <text x="140" y="22" font-family="Vaz" font-weight="600" font-size="11" fill="${C.ink}" text-anchor="end">${formatWeightFa(1750)}</text>
      <path d="M22 10v14M18 24h8M14 14h16M14 14l-3 6a3.6 3.6 0 0 0 6 0Zm16 0-3 6a3.6 3.6 0 0 0 6 0Z" stroke="${C.goldDeep}" stroke-width="1.1" fill="none"/>
    </g>
    <g transform="translate(18 -160)">
      <rect width="112" height="26" rx="13" fill="${C.ivory}" fill-opacity=".88" stroke="#FFFFFF" stroke-opacity=".8"/>
      <text x="56" y="17" font-family="Vaz" font-weight="600" font-size="9.5" fill="${C.ink70}" text-anchor="middle">دست‌ساز · ۱۸ عیار</text>
    </g>
  </g>

  <!-- section: featured -->
  <text x="${W - gut}" y="862" font-family="Vaz" font-size="10.5" fill="${C.goldDeep}" text-anchor="end">از پایگاه داده D1</text>
  <text x="${W - gut}" y="892" font-family="Est" font-weight="700" font-size="21" fill="${C.ink}" text-anchor="end">منتخب محصولات</text>
  ${products
    .map((p, i) => {
      const x = W - gut - (i + 1) * cardW - i * 12;
      const y = 912;
      return `
    <g transform="translate(${x} ${y})">
      <rect width="${cardW}" height="${cardW * 1.06}" rx="18" fill="#F3EDE3" stroke="${C.line}"/>
      ${plaque(cardW / 2, cardW * 0.5, cardW * 0.3, p.t.slice(-1))}
      <g transform="translate(${cardW - 10} ${cardW * 1.06 - 12})">
        <rect x="-118" y="-26" width="118" height="26" rx="13" fill="${C.ivory}" fill-opacity=".9" stroke="#FFFFFF" stroke-opacity=".8"/>
        <text x="-8" y="-8" font-family="Vaz" font-weight="600" font-size="9.5" fill="${C.ink}" text-anchor="end">${formatWeightFa(p.w)}</text>
      </g>
      <circle cx="${cardW - 22}" cy="22" r="15" fill="${C.ivory}" fill-opacity=".92" stroke="#FFFFFF"/>
      <path d="M${cardW - 22} 16v12M${cardW - 28} 22h12" stroke="${C.ink}" stroke-width="1.4"/>
      <text x="${cardW}" y="${cardW * 1.06 + 24}" font-family="Vaz" font-weight="600" font-size="11.5" fill="${C.ink}" text-anchor="end">${p.t}</text>
      <text x="${cardW}" y="${cardW * 1.06 + 40}" font-family="Vaz" font-size="9" fill="${C.ink50}" text-anchor="end">${p.c}</text>
    </g>`;
    })
    .join("")}

  <!-- weight system proof -->
  <g transform="translate(${gut} 1180)">
    <rect width="${W - gut * 2}" height="96" rx="18" fill="${C.ivory}" stroke="${C.line}"/>
    <text x="${W - gut * 2 - 16}" y="30" font-family="Vaz" font-size="10.5" fill="${C.goldDeep}" text-anchor="end">سیستم وزن — عدد صحیح سوت</text>
    <text x="${W - gut * 2 - 16}" y="54" font-family="Vaz" font-size="12" fill="${C.ink70}" text-anchor="end">weight_soot = 1750</text>
    <text x="${W - gut * 2 - 16}" y="76" font-family="Est" font-weight="700" font-size="18" fill="${C.ink}" text-anchor="end">${formatWeightFa(1750)}</text>
  </g>

  <!-- CTA band -->
  <g transform="translate(${gut} 1306)">
    <rect width="${W - gut * 2}" height="150" rx="22" fill="url(#silk)" stroke="${C.goldSoft}"/>
    <text x="${W - gut * 2 - 18}" y="34" font-family="Est" font-weight="700" font-size="17" fill="${C.ink}" text-anchor="end">قیمت روز در واتساپ</text>
    <text x="${W - gut * 2 - 18}" y="58" font-family="Vaz" font-size="10.5" fill="${C.ink70}" text-anchor="end">محصولات را به سبد استعلام اضافه کنید</text>
    <text x="${W - gut * 2 - 18}" y="76" font-family="Vaz" font-size="10.5" fill="${C.ink70}" text-anchor="end">و سفارش را با یک پیام نهایی کنید.</text>
    <rect x="${W - gut * 2 - 18 - 132}" y="94" width="132" height="38" rx="19" fill="url(#gold)"/>
    <text x="${W - gut * 2 - 18 - 66}" y="118" font-family="Vaz" font-weight="600" font-size="12" fill="#FFFDF8" text-anchor="middle">استعلام واتساپ</text>
  </g>

  <!-- mobile bottom nav -->
  <g transform="translate(${gut} 1550)">
    <rect width="${W - gut * 2}" height="66" rx="33" fill="${C.ivory}" fill-opacity=".94" stroke="#FFFFFF"/>
    ${["خانه", "فروشگاه", "سبد", "تماس"]
      .map((l, i) => {
        const cw = (W - gut * 2) / 4;
        const cx = W - gut * 2 - cw * (i + 0.5);
        const active = i === 0;
        return `
      ${active ? `<rect x="${cx - 34}" y="8" width="68" height="50" rx="25" fill="${C.gold}" fill-opacity=".14"/>` : ""}
      ${["M3 10.2 12 3.5l9 6.7M5.5 9v10.5h13V9", "M3.5 8.5 5 4h14l1.5 4.5M4 8.5h16v10.8a1.2 1.2 0 0 1-1.2 1.2H5.2a1.2 1.2 0 0 1-1.2-1.2ZM9 12.2a3 3 0 0 0 6 0", "M5.5 8.2h13l-1 11.3a1.4 1.4 0 0 1-1.4 1.3H7.9a1.4 1.4 0 0 1-1.4-1.3ZM9 10V7.4a3 3 0 0 1 6 0V10", "M8.2 3.8 9.9 8c.1.3 0 .6-.2.8L8.3 10a12 12 0 0 0 5.7 5.7l1.2-1.4c.2-.2.5-.3.8-.2l4.2 1.7c.3.1.5.4.5.7v3c0 .5-.4.9-.9 1-8.3-.3-14.9-6.9-15.2-15.2 0-.5.4-.9.9-.9h3c.3 0 .6.2.7.4Z"]
        .map((d, idx) => `<g transform="translate(${W - gut * 2 - (W - gut * 2) / 4 * (idx + 0.5) - 8} 18)"><path d="${d}" stroke="${idx === 0 ? C.goldDeep : C.ink50}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`)
        .join("")}
      <text x="${cx}" y="54" font-family="Vaz" font-weight="600" font-size="8.5" fill="${active ? C.goldDeep : C.ink50}" text-anchor="middle">${l}</text>`;
      })
      .join("")}
  </g>
</svg>`;
}

/* ---------------- دسکتاپ ۱۴۴۰ ---------------- */
function desktopSVG() {
  const W = 1440;
  const H = 900;
  const gut = 72;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${FONTS}${gradientDefs}
  <rect width="${W}" height="${H}" fill="${C.cream}"/>
  <rect width="${W}" height="${H}" fill="url(#bgGlow)"/>

  <!-- header -->
  <rect width="${W}" height="76" fill="${C.cream}" fill-opacity=".92"/>
  <line x1="0" y1="76" x2="${W}" y2="76" stroke="${C.line}"/>
  <g transform="translate(${W - gut - 22} 38)">
    <circle r="22" fill="url(#gold)"/>
    <text y="8" font-family="Est" font-weight="800" font-size="21" fill="#FFFDF8" text-anchor="middle">M</text>
  </g>
  <text x="${W - gut - 56}" y="36" font-family="Est" font-weight="800" font-size="21" fill="${C.ink}" text-anchor="end">Masi.gold</text>
  <text x="${W - gut - 56}" y="54" font-family="Vaz" font-size="8.5" letter-spacing="3" fill="${C.ink50}" text-anchor="end" direction="ltr">GOLD · PLAQUES</text>
  ${["خانه", "فروشگاه", "سفارش اختصاصی", "درباره ما", "تماس"]
    .map((l, i) => `<text x="${W / 2 + 150 - i * 96}" y="44" font-family="Vaz" font-size="13" fill="${i === 0 ? C.ink : C.ink70}" text-anchor="middle">${l}</text>`)
    .join("")}
  <g transform="translate(${gut + 16} 38)">
    <circle r="17" fill="${C.ivory}" stroke="${C.line}"/>
    <path d="M-6-6a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm4.5 10.5 4 4" stroke="${C.ink}" stroke-width="1.5" fill="none"/>
  </g>

  <!-- hero copy (right side for RTL) -->
  <g transform="translate(${W - gut} 190)">
    <text y="0" font-family="Vaz" font-size="12" fill="${C.goldDeep}" text-anchor="end">پیش‌نمایش فاز ۱ — زیرساخت و پایه</text>
    <text y="64" font-family="Est" font-weight="800" font-size="64" fill="${C.ink}" text-anchor="end">درخششِ ظریف،</text>
    <text y="136" font-family="Est" font-weight="800" font-size="64" fill="${C.ink}" text-anchor="end">ماندگار در دستانِ تو</text>
    <text y="188" font-family="Vaz" font-size="16" fill="${C.ink70}" text-anchor="end">خانه‌ی پلاک‌های طلا با اجرت دست‌ساز و اصالت ایرانی.</text>
    <text y="216" font-family="Vaz" font-size="16" fill="${C.ink70}" text-anchor="end">محصولات را ببینید و قیمت روز را در واتساپ بگیرید.</text>
    <g transform="translate(-432 250)">
      <rect width="196" height="52" rx="26" fill="url(#gold)"/>
      <text x="98" y="32" font-family="Vaz" font-weight="600" font-size="14" fill="#FFFDF8" text-anchor="middle">مشاهده کالکشن</text>
      <rect x="212" width="196" height="52" rx="26" fill="${C.ivory}" stroke="${C.goldSoft}"/>
      <text x="310" y="32" font-family="Vaz" font-weight="600" font-size="14" fill="${C.ink}" text-anchor="middle">گفت‌وگو در واتساپ</text>
    </g>
  </g>

  <!-- hero stage (left) -->
  <g transform="translate(${W / 2 - 210} 430)">
    <radialGradient id="stageBg2" cx="50%" cy="50%" r="60%">
      <stop offset="0" stop-color="#C9A86A" stop-opacity=".2"/><stop offset="1" stop-color="#C9A86A" stop-opacity="0"/>
    </radialGradient>
    <ellipse rx="300" ry="280" fill="url(#stageBg2)"/>
    <rect x="-230" y="-216" width="470" height="410" rx="40" fill="url(#silk)" filter="url(#soft2)" opacity=".95"/>
    <rect x="-230" y="-216" width="470" height="410" rx="40" fill="url(#silk)"/>
    <rect x="-212" y="-198" width="434" height="374" rx="34" fill="none" stroke="${C.goldDeep}" stroke-opacity=".4"/>
    ${plaque(2, -10, 105, "M")}
    <g transform="translate(-232 148)">
      <rect width="190" height="42" rx="21" fill="${C.ivory}" fill-opacity=".9" stroke="#FFFFFF" stroke-opacity=".85"/>
      <text x="178" y="27" font-family="Vaz" font-weight="600" font-size="13" fill="${C.ink}" text-anchor="end">${formatWeightFa(1750)}</text>
      <path d="M28 12v18M23 30h10M18 17h20M18 17l-4 8a4.4 4.4 0 0 0 8 0Zm20 0-4 8a4.4 4.4 0 0 0 8 0Z" stroke="${C.goldDeep}" stroke-width="1.3" fill="none"/>
    </g>
    <g transform="translate(40 -228)">
      <rect width="140" height="30" rx="15" fill="${C.ivory}" fill-opacity=".9" stroke="#FFFFFF"/>
      <text x="70" y="20" font-family="Vaz" font-weight="600" font-size="10.5" fill="${C.ink70}" text-anchor="middle">دست‌ساز · ۱۸ عیار</text>
    </g>
  </g>
</svg>`;
}

await sharp(Buffer.from(mobileSVG())).png().toFile(join(OUT, "preview-mobile.png"));
await sharp(Buffer.from(desktopSVG())).png().toFile(join(OUT, "preview-desktop.png"));
console.log("✓ docs/preview-mobile.png و docs/preview-desktop.png رندر شدند.");
