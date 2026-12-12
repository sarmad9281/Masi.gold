import { html, type SafeHtml, raw } from "../lib/html";

/**
 * قاب طلایی مزّین — عنصر امضای کانسپت‌های تأییدشده.
 * کمان/کارتوش با لبه‌های چین‌دار، حاشیه گل‌برجسته و درخشش طلایی.
 * SVG درون‌خطی، سبک، بدون تصویر خارجی.
 */

/**
 * پلاک طلایی مزّین — قلب کانسپت تأییدشده.
 * سپرِ نرم با گوشه‌های پیچیده (rolled corners)، حاشیه‌ی حکاکی‌شده،
 * ردیف مهره‌های طلایی، تاجِ عربی‌اسک و فیلگران گوشه‌ها.
 */
export const plaqueFrameSvg = raw(`
<svg viewBox="0 0 440 380" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="pf-body" x1=".08" y1="0" x2=".92" y2="1">
      <stop offset="0"    stop-color="#F6E4B6"/>
      <stop offset=".13"  stop-color="#EBD198"/>
      <stop offset=".3"   stop-color="#DBB873"/>
      <stop offset=".47"  stop-color="#C8A057"/>
      <stop offset=".64"  stop-color="#B48A42"/>
      <stop offset=".8"   stop-color="#9D7530"/>
      <stop offset="1"    stop-color="#8A6427"/>
    </linearGradient>
    <linearGradient id="pf-inner" x1=".1" y1="0" x2=".7" y2="1">
      <stop offset="0"   stop-color="#F7E8C2"/>
      <stop offset=".34" stop-color="#EFD9A5"/>
      <stop offset=".7"  stop-color="#E2C588"/>
      <stop offset="1"   stop-color="#D2B173"/>
    </linearGradient>
    <linearGradient id="pf-edge" x1="0" y1="0" x2=".2" y2="1">
      <stop offset="0"   stop-color="#FFFDF4" stop-opacity=".95"/>
      <stop offset=".34" stop-color="#FFF3D2" stop-opacity=".5"/>
      <stop offset=".68" stop-color="#7A5C24" stop-opacity=".3"/>
      <stop offset="1"   stop-color="#FFF6DC" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="pf-roll" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0"   stop-color="#FFF8E4"/>
      <stop offset=".42" stop-color="#E2C68F"/>
      <stop offset=".72" stop-color="#B08F4F"/>
      <stop offset="1"   stop-color="#8A6A2E"/>
    </linearGradient>
    <linearGradient id="pf-sheen" x1="0" y1="0" x2=".7" y2="1">
      <stop offset="0"   stop-color="#FFFFFF" stop-opacity=".5"/>
      <stop offset=".3"  stop-color="#FFFFFF" stop-opacity=".07"/>
      <stop offset=".52" stop-color="#6E4F1A" stop-opacity=".12"/>
      <stop offset=".74" stop-color="#FFFFFF" stop-opacity=".1"/>
      <stop offset="1"   stop-color="#6E4F1A" stop-opacity=".16"/>
    </linearGradient>
    <radialGradient id="pf-glow" cx="50%" cy="14%" r="62%">
      <stop offset="0" stop-color="#FFFDF4" stop-opacity=".62"/>
      <stop offset="1" stop-color="#FFFDF4" stop-opacity="0"/>
    </radialGradient>
    <filter id="pf-soft" x="-12%" y="-12%" width="124%" height="126%">
      <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#7A5C24" flood-opacity=".36"/>
    </filter>
  </defs>

  <!-- ======= بدنه‌ی طلایی (سپر با گوشه‌های پیچیده) ======= -->
  <g filter="url(#pf-soft)">
    <path fill="url(#pf-body)" d="
      M 96 40
      L 344 40
      C 370 40 384 47 392 64
      C 399 79 404 93 396 106
      C 389 117 378 121 371 130
      L 371 262
      C 371 294 359 322 335 336
      C 315 348 291 358 261 364
      C 247 367 233 370 220 370
      C 207 370 193 367 179 364
      C 149 358 125 348 105 336
      C 81 322 69 294 69 262
      L 69 130
      C 62 121 51 117 44 106
      C 36 93 41 79 48 64
      C 56 47 70 40 96 40 Z"/>

    <!-- لبه‌ی نوری -->
    <path fill="none" stroke="url(#pf-edge)" stroke-width="6" d="
      M 96 44 L 344 44 C 368 44 380 50 387 66
      C 393 79 398 91 391 103 C 384 113 373 117 366 126
      L 366 262 C 366 292 355 318 332 332
      C 312 344 288 354 259 360
      C 246 363 233 366 220 366
      C 207 366 194 363 181 360
      C 152 354 128 344 108 332
      C 85 318 74 292 74 262 L 74 126
      C 67 117 56 113 49 103 C 42 91 47 79 53 66
      C 60 50 72 44 96 44 Z"/>
  </g>

  <!-- ======= صفحه‌ی داخلی ======= -->
  <path fill="url(#pf-inner)" d="
    M 106 58
    L 334 58
    C 352 58 360 63 365 75
    C 369 85 373 94 368 102
    C 362 111 354 114 349 121
    L 349 259
    C 349 282 341 303 323 315
    C 306 325 285 334 259 339
    C 246 342 233 344 220 344
    C 207 344 194 342 181 339
    C 155 334 134 325 117 315
    C 99 303 91 282 91 259
    L 91 121
    C 86 114 78 111 72 102
    C 67 94 71 85 75 75
    C 80 63 88 58 106 58 Z"/>

  <!-- درخشش فلز -->
  <path fill="url(#pf-sheen)" d="
    M 106 58 L 334 58 C 352 58 360 63 365 75 C 369 85 373 94 368 102
    C 362 111 354 114 349 121 L 349 259 C 349 282 341 303 323 315
    C 306 325 285 334 259 339 C 246 342 233 344 220 344
    C 181 344 155 334 117 315 L 117 315 L 220 344 Z"/>
  <path fill="url(#pf-glow)" d="
    M 106 58 L 334 58 C 352 58 360 63 365 75 C 369 85 373 94 368 102
    C 362 111 354 114 349 121 L 349 200 L 91 200 L 91 121
    C 86 114 78 111 72 102 C 67 94 71 85 75 75 C 80 63 88 58 106 58 Z"/>

  <!-- ======= حاشیه‌ی حکاکی (دو خط) ======= -->
  <path fill="none" stroke="#8A6A2E" stroke-opacity=".34" stroke-width="1.6" d="
    M 116 70 L 324 70 C 338 70 344 74 348 83 C 351 90 354 97 350 103
    C 346 110 340 112 336 118 L 336 256
    C 336 276 329 294 314 304 C 299 313 280 321 257 326
    C 245 328 232 330 220 330 C 208 330 195 328 183 326
    C 160 321 141 313 126 304 C 111 294 104 276 104 256
    L 104 118 C 100 112 94 110 90 103 C 86 97 89 90 92 83
    C 96 74 102 70 116 70 Z"/>

  <!-- ======= مهره‌های طلایی (beading) ======= -->
  <g fill="#8A6A2E" fill-opacity=".3">
    <circle cx="132" cy="64" r="1.6"/><circle cx="152" cy="64" r="1.6"/><circle cx="172" cy="64" r="1.6"/>
    <circle cx="192" cy="64" r="1.6"/><circle cx="212" cy="64" r="1.6"/><circle cx="232" cy="64" r="1.6"/>
    <circle cx="252" cy="64" r="1.6"/><circle cx="272" cy="64" r="1.6"/><circle cx="292" cy="64" r="1.6"/>
    <circle cx="126" cy="78" r="1.4"/><circle cx="240" cy="78" r="1.4"/>
  </g>

  <!-- ======= تاج/عربی‌اسک بالای پلاک ======= -->
  <g fill="none" stroke="#8A6A2E" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round">
    <path d="M 196 48 C 202 38 210 34 220 42 C 230 34 238 38 244 48"/>
    <path d="M 204 52 C 210 46 216 46 220 52 C 224 46 230 46 236 52"/>
  </g>
  <path d="M 220 40 l 4.5 5 -4.5 5 -4.5 -5 Z" fill="#8A6A2E" fill-opacity=".55"/>

  <!-- ======= فیلگران گوشه‌ها (اسلیمی) ======= -->
  <g fill="none" stroke="#8A6A2E" stroke-opacity=".42" stroke-width="2" stroke-linecap="round">
    <!-- بالا راست -->
    <path d="M 318 84 C 326 84 330 90 328 97 C 327 102 322 103 319 99 C 316 95 319 90 324 91"/>
    <path d="M 332 78 C 340 80 342 88 338 94"/>
    <!-- بالا چپ -->
    <path d="M 122 84 C 114 84 110 90 112 97 C 113 102 118 103 121 99 C 124 95 121 90 116 91"/>
    <path d="M 108 78 C 100 80 98 88 102 94"/>
    <!-- پایین راست -->
    <path d="M 318 318 C 326 316 330 310 328 303 C 327 298 322 297 319 301 C 316 305 319 310 324 309"/>
    <!-- پایین چپ -->
    <path d="M 122 318 C 114 316 110 310 112 303 C 113 298 118 297 121 301 C 124 305 121 310 116 309"/>
  </g>

  <!-- ======= ردیف مهره‌های محیطی (bead border) ======= -->
  <g fill="#8A6A2E" fill-opacity=".28">
    <circle cx="90" cy="150" r="1.7"/><circle cx="90" cy="180" r="1.7"/><circle cx="90" cy="210" r="1.7"/>
    <circle cx="90" cy="240" r="1.7"/><circle cx="92" cy="268" r="1.7"/><circle cx="98" cy="292" r="1.7"/>
    <circle cx="350" cy="150" r="1.7"/><circle cx="350" cy="180" r="1.7"/><circle cx="350" cy="210" r="1.7"/>
    <circle cx="350" cy="240" r="1.7"/><circle cx="348" cy="268" r="1.7"/><circle cx="342" cy="292" r="1.7"/>
    <circle cx="120" cy="332" r="1.7"/><circle cx="150" cy="338" r="1.7"/><circle cx="180" cy="342" r="1.7"/>
    <circle cx="260" cy="342" r="1.7"/><circle cx="290" cy="338" r="1.7"/><circle cx="320" cy="332" r="1.7"/>
  </g>

  <!-- ======= بادبزن اسلیمی پشت تیتر ======= -->
  <g fill="none" stroke="#8A6A2E" stroke-opacity=".16" stroke-width="1.4" stroke-linecap="round">
    <path d="M 220 168 C 190 140 168 132 148 140"/>
    <path d="M 220 168 C 190 152 172 152 158 162"/>
    <path d="M 220 168 C 250 140 272 132 292 140"/>
    <path d="M 220 168 C 250 152 268 152 282 162"/>
    <path d="M 220 300 C 196 322 178 330 160 324"/>
    <path d="M 220 300 C 244 322 262 330 280 324"/>
  </g>

  <!-- ======= گل میانی پایین ======= -->
  <g stroke="#8A6A2E" stroke-opacity=".4" stroke-width="1.6" fill="none" stroke-linecap="round">
    <path d="M 220 318 c -5 -8 -14 -8 -16 0 c -2 8 8 12 16 6 c 8 6 18 2 16 -6 c -2 -8 -11 -8 -16 0"/>
    <path d="M 220 324 v 6"/>
  </g>

  <!-- ======= حلقه‌ی آویز ======= -->
  <g fill="none" stroke="url(#pf-roll)" stroke-width="5" stroke-linecap="round">
    <path d="M 208 40 C 208 26 214 20 220 20 C 226 20 232 26 232 40"/>
  </g>
</svg>
`);

/** زنجیره‌ی حلقه‌های طلایی برای آویز هیرو */
export const chainSvg = raw(`
<svg viewBox="0 0 120 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ch-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6E9C9"/><stop offset=".5" stop-color="#CBA96B"/><stop offset="1" stop-color="#9A7838"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="url(#ch-g)" stroke-width="3.2" stroke-linecap="round">
    <path d="M60 0 C 60 20, 30 26, 30 46 C 30 66, 90 70, 90 92 C 90 112, 30 118, 30 140 C 30 162, 90 166, 90 188 C 90 208, 60 214, 60 232"/>
  </g>
  <g fill="none" stroke="url(#ch-g)" stroke-width="2">
    <ellipse cx="60" cy="244" rx="9" ry="12"/>
  </g>
</svg>
`);

/** ذرات طلایی — عنصر «گرد و غبار طلایی» کانسپت */
export function goldDust(count = 18, seed = 7): SafeHtml {
  const dots = Array.from({ length: count }, (_, i) => {
    const n = (i * 37 + seed * 13) % 100;
    const m = (i * 53 + seed * 29) % 100;
    const size = 2 + ((i * 7 + seed) % 5);
    const dur = 7 + ((i * 5 + seed) % 11);
    const delay = ((i * 13 + seed) % 90) / 10;
    const drift = ((i % 7) - 3) * 12;
    const opacity = 0.25 + ((i * 11) % 45) / 100;
    return `<span class="dust" style="inset-inline-start:${n}%;inset-block-start:${m}%;--d-size:${size}px;--d-dur:${dur}s;--d-delay:${delay}s;--d-drift:${drift}px;--d-opacity:${opacity.toFixed(2)}"></span>`;
  });
  return html`<div class="gold-dust" aria-hidden="true">${raw(dots.join(""))}</div>`;
}

/** تیغه‌ی درخشان افقی با الماس میانی (جداکننده‌ی لوکس) */
export const flourishSvg = raw(`
<svg viewBox="0 0 240 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="fl-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#C9A86A" stop-opacity="0"/>
      <stop offset=".5" stop-color="#C9A86A"/>
      <stop offset="1" stop-color="#C9A86A" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <line x1="0" y1="12" x2="100" y2="12" stroke="url(#fl-g)" stroke-width="1"/>
  <line x1="140" y1="12" x2="240" y2="12" stroke="url(#fl-g)" stroke-width="1"/>
  <g transform="translate(120 12)">
    <rect x="-5" y="-5" width="10" height="10" rx="1.5" transform="rotate(45)" fill="#C9A86A"/>
    <rect x="-2.4" y="-2.4" width="4.8" height="4.8" rx="1" transform="rotate(45)" fill="#FFFDF8"/>
  </g>
</svg>
`);
