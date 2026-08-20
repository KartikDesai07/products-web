"use client";

import { useLang } from "@/lib/i18n";
import { PickupLine } from "@/components/pickup-line";
import { ReceiptDemo } from "@/components/receipt-demo";

// Entrance is CSS-driven (see globals.css .enter-*) so the hero is painted
// visible in SSR and animates in on first paint — never blank while JS loads.
const COPY = {
  en: {
    eyebrow: "Cafe · Restaurant · Cloud POS",
    // Rendered as two lines; odd-indexed words carry the amber accent.
    headline: ["Fast", "billing.", "Clean", "books."],
    sub: "Your cafe's complete billing system — KOT in 3 seconds, GST-ready thermal receipts, table management, customer khata. And yes: billing keeps running even when the internet does not.",
    ctaPrimary: "Book a free demo",
    ctaSecondary: "See it in 2 minutes",
    chips: ["₹0 monthly rent", "Works offline", "GST + FSSAI bills"],
    scribble: "prints in 3 sec, seriously →",
  },
  hi: {
    eyebrow: "Cafe · Restaurant · Cloud POS",
    headline: ["Dhandha", "tez.", "Hisaab", "saaf."],
    sub: "Aapke cafe ka complete billing system — 3 second me KOT, GST-ready thermal receipts, table management, customer khata. Aur haan: internet jaye to bhi billing nahi rukti.",
    ctaPrimary: "Free demo book karo",
    ctaSecondary: "2 minute me samjho",
    chips: ["₹0 monthly rent", "Offline-ready", "GST + FSSAI bills"],
    scribble: "3 second me print, sach me →",
  },
} as const;

export function Hero() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="top" className="relative overflow-hidden pt-36 pb-20 sm:pt-44">
      {/* warm counter light falling from above */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(201,138,75,0.16),transparent)]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p
            className="enter-fade font-mono text-[11px] sm:text-xs tracking-[0.28em] uppercase text-amber"
            style={{ animationDelay: "0.1s" }}
          >
            {t.eyebrow}
          </p>

          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            {[0, 1].map((line) => (
              <span key={line} className="block">
                {t.headline.slice(line * 2, line * 2 + 2).map((word, i) => {
                  const wordIndex = line * 2 + i;
                  return (
                    <span
                      key={`${lang}-${word}`}
                      className={`enter-rise inline-block ${
                        wordIndex % 2 === 1 ? "text-amber" : "text-cream"
                      }`}
                      style={{ animationDelay: `${0.15 + wordIndex * 0.09}s` }}
                    >
                      {word}
                      {i === 0 && <span aria-hidden>&nbsp;</span>}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>

          <p
            className="enter-rise mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg"
            style={{ animationDelay: "0.55s" }}
          >
            {t.sub}
          </p>

          <div
            className="enter-rise mt-8 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "0.7s" }}
          >
            <a
              href="#demo"
              className="rounded-full bg-amber px-7 py-3.5 text-base font-semibold text-ink shadow-[0_12px_40px_-12px_rgba(255,173,51,0.55)] transition-transform hover:scale-[1.05] hover:-rotate-1 active:scale-[0.98]"
            >
              {t.ctaPrimary}
            </a>
            <a
              href="#features"
              className="rounded-full border border-line px-7 py-3.5 text-base font-medium text-cream transition-colors hover:border-amber hover:text-amber"
            >
              {t.ctaSecondary}
            </a>
          </div>

          <ul
            className="enter-fade mt-10 flex flex-wrap gap-x-6 gap-y-2"
            style={{ animationDelay: "0.9s" }}
          >
            {t.chips.map((chip) => (
              <li
                key={chip}
                className="flex items-center gap-2 font-mono text-xs text-muted"
              >
                <span aria-hidden className="text-amber">
                  ✓
                </span>
                {chip}
              </li>
            ))}
          </ul>

          <div className="enter-fade mt-8" style={{ animationDelay: "1.1s" }}>
            <PickupLine />
          </div>
        </div>

        <div
          className="enter-rise relative"
          style={{ animationDelay: "0.35s" }}
        >
          <p
            aria-hidden
            className="absolute -top-7 right-2 z-10 -rotate-3 font-hand text-base text-amber sm:right-8"
          >
            {t.scribble}
          </p>
          <ReceiptDemo />
        </div>
      </div>
    </section>
  );
}
