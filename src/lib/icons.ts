/** آیکون‌های SVG سبک — خط طلایی، ۲۴px، currentColor — ثابت و قابل‌اعتماد */
import { raw } from "./html";
import type { SafeHtml } from "./html";

const attrs = `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

const ICON_PATHS = {
  home: `<svg ${attrs}><path d="M3.5 10.2 12 3.5l8.5 6.7"/><path d="M5.5 9v10.5h13V9"/><path d="M9.8 19.5v-5.4h4.4v5.4"/></svg>`,
  shop: `<svg ${attrs}><path d="M4 8.5 5.2 4h13.6L20 8.5"/><path d="M4 8.5h16v10.8a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 19.3Z"/><path d="M9 12.2a3 3 0 0 0 6 0"/></svg>`,
  bag: `<svg ${attrs}><path d="M5.5 8.2h13l-1 11.3a1.4 1.4 0 0 1-1.4 1.3H7.9a1.4 1.4 0 0 1-1.4-1.3Z"/><path d="M9 10V7.4a3 3 0 0 1 6 0V10"/></svg>`,
  whatsapp: `<svg ${attrs} stroke-width="0"><path fill="currentColor" d="M12.04 2.5c-5.23 0-9.49 4.24-9.49 9.46 0 1.67.44 3.3 1.28 4.74L2.5 21.5l4.93-1.29a9.5 9.5 0 0 0 4.61 1.17h.01c5.23 0 9.49-4.24 9.49-9.46a9.4 9.4 0 0 0-2.78-6.69 9.45 9.45 0 0 0-6.72-2.73Zm0 17.3a7.9 7.9 0 0 1-4.02-1.1l-.29-.17-2.93.77.78-2.85-.19-.3a7.85 7.85 0 0 1-1.21-4.19c0-4.34 3.54-7.87 7.88-7.87 2.1 0 4.08.82 5.56 2.3a7.8 7.8 0 0 1 2.3 5.58c0 4.34-3.54 7.87-7.88 7.87Zm4.33-5.9c-.24-.12-1.4-.69-1.62-.77-.22-.08-.38-.12-.53.12-.16.24-.62.77-.76.93-.14.16-.28.18-.52.06-.24-.12-1-.37-1.9-1.17-.7-.62-1.17-1.39-1.31-1.63-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.53-1.28-.73-1.75-.19-.46-.39-.4-.53-.4h-.45c-.16 0-.41.06-.63.3-.22.24-.83.81-.83 1.97s.85 2.29.97 2.45c.12.16 1.67 2.55 4.05 3.57.57.24 1.01.39 1.36.5.57.18 1.09.16 1.5.1.46-.07 1.4-.57 1.6-1.13.2-.55.2-1.03.14-1.13-.06-.1-.22-.16-.46-.28Z"/></svg>`,
  phone: `<svg ${attrs}><path d="M8.2 3.8 9.9 8c.1.3 0 .6-.2.8L8.3 10a12 12 0 0 0 5.7 5.7l1.2-1.4c.2-.2.5-.3.8-.2l4.2 1.7c.3.1.5.4.5.7v3c0 .5-.4.9-.9 1-8.3-.3-14.9-6.9-15.2-15.2 0-.5.4-.9.9-.9h3c.3 0 .6.2.7.4Z"/></svg>`,
  search: `<svg ${attrs}><circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6"/></svg>`,
  heart: `<svg ${attrs}><path d="M12 20.2S3.8 15.4 3.8 9.6a4.4 4.4 0 0 1 8.2-2.3 4.4 4.4 0 0 1 8.2 2.3c0 5.8-8.2 10.6-8.2 10.6Z"/></svg>`,
  plus: `<svg ${attrs}><path d="M12 5v14M5 12h14"/></svg>`,
  minus: `<svg ${attrs}><path d="M5 12h14"/></svg>`,
  close: `<svg ${attrs}><path d="m6 6 12 12M18 6 6 18"/></svg>`,
  menu: `<svg ${attrs}><path d="M4 7h16M4 12h16M4 17h10"/></svg>`,
  chevronStart: `<svg ${attrs}><path d="m9.5 6 6 6-6 6"/></svg>`,
  chevronEnd: `<svg ${attrs}><path d="m14.5 6-6 6 6 6"/></svg>`,
  check: `<svg ${attrs}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
  sparkle: `<svg ${attrs}><path d="M12 3.5c.5 3.6 1.9 5.5 5.5 6-3.6.5-5 2.4-5.5 6-.5-3.6-1.9-5.5-5.5-6 3.6-.5 5-2.4 5.5-6Z"/><path d="M18.5 14.5c.3 1.9 1 2.7 2.9 3-1.9.3-2.6 1.1-2.9 3-.3-1.9-1-2.7-2.9-3 1.9-.3 2.6-1.1 2.9-3Z"/></svg>`,
  scale: `<svg ${attrs}><path d="M12 4v16"/><path d="M7 20h10"/><path d="M5 8h14"/><path d="M5 8 2.8 13a2.6 2.6 0 0 0 4.4 0Z"/><path d="M19 8l-2.2 5a2.6 2.6 0 0 0 4.4 0Z"/></svg>`,
  shield: `<svg ${attrs}><path d="M12 3.5 5 6v6c0 4.2 2.9 7 7 8.5 4.1-1.5 7-4.3 7-8.5V6Z"/><path d="m9 11.8 2.2 2.2 4-4.2"/></svg>`,
  gift: `<svg ${attrs}><path d="M4 10.5h16V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/><path d="M3 7h18v3.5H3Z"/><path d="M12 7v14"/><path d="M12 7s-1-4-4-4a2 2 0 0 0 0 4Z"/><path d="M12 7s1-4 4-4a2 2 0 0 1 0 4Z"/></svg>`,
  truck: `<svg ${attrs}><path d="M2.8 6.5h11v10h-11Z"/><path d="M13.8 10h3.6l3.3 3.3v3.2h-6.9Z"/><circle cx="6.8" cy="18.2" r="1.7"/><circle cx="17.2" cy="18.2" r="1.7"/></svg>`,
  instagram: `<svg ${attrs}><rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.6"/><circle cx="12" cy="12" r="3.8"/><circle cx="17" cy="7" r="0.6" fill="currentColor"/></svg>`,
  info: `<svg ${attrs}><circle cx="12" cy="12" r="8.8"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.5" fill="currentColor"/></svg>`,
  rotate: `<svg ${attrs}><path d="M4.8 9.2a7.5 7.5 0 0 1 12.9-2.3"/><path d="M17.7 3.4v3.6h-3.6"/><path d="M19.2 14.8a7.5 7.5 0 0 1-12.9 2.3"/><path d="M6.3 20.6v-3.6h3.6"/></svg>`,
  zoomIn: `<svg ${attrs}><circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6M11 8.4v5.2M8.4 11h5.2"/></svg>`,
  zoomOut: `<svg ${attrs}><circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6M8.4 11h5.2"/></svg>`,
  drag: `<svg ${attrs}><path d="M9 11V6.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V5.8a1.5 1.5 0 0 1 3 0v6"/><path d="M15 11.4V8.8a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.2a5 5 0 0 1-3.8-1.8l-3-3.7a1.5 1.5 0 0 1 2.3-1.9L9 15.3V7.5a1.5 1.5 0 0 1 3 0"/></svg>`,
  sparkles: `<svg ${attrs}><path d="M11 3.8c.5 3.3 1.7 5 5 5.5-3.3.5-4.5 2.2-5 5.5-.5-3.3-1.7-5-5-5.5 3.3-.5 4.5-2.2 5-5.5Z"/><path d="M17.8 13.6c.3 1.7.9 2.4 2.6 2.7-1.7.3-2.3 1-2.6 2.7-.3-1.7-.9-2.4-2.6-2.7 1.7-.3 2.3-1 2.6-2.7Z"/></svg>`,
  filter: `<svg ${attrs}><path d="M4 7h16M7 12h10M10 17h4"/></svg>`,
  arrowStart: `<svg ${attrs}><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>`,
  arrowEnd: `<svg ${attrs}><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
  copy: `<svg ${attrs}><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 5.6A2.6 2.6 0 0 0 12.4 3H6.6A2.6 2.6 0 0 0 4 5.6v5.8A2.6 2.6 0 0 0 6.6 14"/></svg>`,
  db: `<svg ${attrs}><ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/></svg>`,
  telegram: `<svg ${attrs} stroke-width="0"><path fill="currentColor" d="M21.4 4.3 2.9 11.5c-.9.35-.88 1.66.03 1.97l4.1 1.4 1.6 5.1c.22.7 1.1.9 1.6.37l2.3-2.4 4.3 3.2c.62.46 1.5.12 1.67-.63l3.1-14.6c.2-.9-.7-1.6-1.5-1.3ZM9.2 14.1l8.4-5.3-7 6.3-.3 3.3-1.1-4.3Z"/></svg>`,
  medal: `<svg ${attrs}><circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 4h7M9.6 4l1.4 5M14.4 4 13 9"/><path d="m12 12.3.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2L9.1 14.4l2-.3Z"/></svg>`,
} as const;

export type IconName = keyof typeof ICON_PATHS;

/** آیکون‌ها به‌صورت SafeHtml — بدون escape دوباره در قالب‌ها */
export const icons: Record<IconName, SafeHtml> = Object.fromEntries(
  Object.entries(ICON_PATHS).map(([name, markup]) => [name, raw(markup)]),
) as Record<IconName, SafeHtml>;
