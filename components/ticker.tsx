"use client";

import { useLang } from "@/lib/i18n";

const COPY = {
  en: {
    items: [
      "Bills in 3 seconds",
      "Kitchen ticket printing",
      "GST + FSSAI ready receipts",
      "Table management",
      "Khata (credit ledger) tracking",
      "Works offline",
      "WhatsApp receipts",
      "Sales reports",
      "58mm · 80mm thermal",
      "Admin + staff roles",
    ],
  },
  hi: {
    items: [
      "3-second billing",
      "KOT printing",
      "GST + FSSAI receipts",
      "Table management",
      "Khata tracking",
      "Offline mode",
      "WhatsApp receipts",
      "Sales reports",
      "58mm · 80mm thermal",
      "Admin + staff roles",
    ],
  },
} as const;

/** KOT-rail ticker: the feature list runs past like tickets on a kitchen rail. */
export function Ticker() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <div
      aria-hidden
      className="relative overflow-hidden border-y border-line bg-ink-2/60 py-3.5"
    >
      <div className="marquee-track flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center">
            {t.items.map((item) => (
              <li
                key={item}
                className="flex items-center gap-6 pr-6 font-mono text-xs uppercase tracking-[0.22em] text-muted"
              >
                <span>{item}</span>
                <span className="text-amber">●</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
