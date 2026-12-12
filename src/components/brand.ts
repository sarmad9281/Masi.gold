import { raw } from "../lib/html";
import type { SafeHtml } from "../lib/html";

/**
 * مهر برند Masi — مدالیون طلایی با حرف M و حلقه‌ی مزّین.
 * امضای بصری سایت: در هدر، فوتر و صفحات ورودی تکرار می‌شود.
 */
export const brandSeal: SafeHtml = raw(`
<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="bs-body" cx="34%" cy="26%" r="82%">
      <stop offset="0" stop-color="#FFFCF0"/>
      <stop offset=".28" stop-color="#F0DDB0"/>
      <stop offset=".58" stop-color="#D3B374"/>
      <stop offset=".84" stop-color="#A8874A"/>
      <stop offset="1" stop-color="#7E6128"/>
    </radialGradient>
    <linearGradient id="bs-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF6DB"/>
      <stop offset=".5" stop-color="#C9A86A"/>
      <stop offset="1" stop-color="#8C6C31"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="30" fill="url(#bs-body)"/>
  <circle cx="32" cy="32" r="27.4" fill="none" stroke="url(#bs-ring)" stroke-width="1"/>
  <circle cx="32" cy="32" r="24.6" fill="none" stroke="#FFFDF8" stroke-opacity=".5" stroke-width=".7"/>
  <!-- تزئین کوچک بالا و پایین -->
  <g fill="#FFFDF8" fill-opacity=".72">
    <rect x="31" y="6.6" width="2" height="2" rx=".5" transform="rotate(45 32 7.6)"/>
    <rect x="31" y="55.4" width="2" height="2" rx=".5" transform="rotate(45 32 56.4)"/>
  </g>
  <text x="32" y="42" text-anchor="middle"
        font-family="Estedad, Vazirmatn, serif" font-size="27" font-weight="800"
        fill="#FFFBF0" fill-opacity=".96" letter-spacing="-.5">M</text>
</svg>
`);

/** نسخه‌ی کوچک برای فوتر و فاوآیکون */
export const brandSealSmall: SafeHtml = raw(`
<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="bs2-body" cx="34%" cy="26%" r="82%">
      <stop offset="0" stop-color="#FFFCF0"/><stop offset=".3" stop-color="#EEDBAE"/>
      <stop offset=".62" stop-color="#D0B070"/><stop offset=".86" stop-color="#A8874A"/><stop offset="1" stop-color="#7E6128"/>
    </radialGradient>
  </defs>
  <circle cx="20" cy="20" r="19" fill="url(#bs2-body)"/>
  <circle cx="20" cy="20" r="16.6" fill="none" stroke="#FFFDF8" stroke-opacity=".55" stroke-width=".8"/>
  <text x="20" y="26.4" text-anchor="middle" font-family="Estedad, Vazirmatn, serif" font-size="17" font-weight="800" fill="#FFFBF0">M</text>
</svg>
`);
