"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { DEMO_PATH, NAV_LINKS, SITE } from "@/lib/site";

const COPY = {
  en: {
    blurb:
      "A POS built for small cafes and restaurants — with zero monthly rent.",
    pages: "Pages",
    talk: "Talk to us",
    demo: "Free demo",
    whatsapp: "WhatsApp",
    signoff: "THANK YOU · VISIT AGAIN",
  },
  hi: {
    blurb:
      "Chhote cafes aur restaurants ke liye banaya gaya POS — bina monthly rent ke.",
    pages: "Pages",
    talk: "Baat kariye",
    demo: "Free demo",
    whatsapp: "WhatsApp",
    signoff: "DHANYAVAAD, PHIR AANA",
  },
} as const;

export function Footer() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <footer className="border-t border-line bg-ink-2/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-extrabold text-cream">
            {SITE.brand}
            <span aria-hidden className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber" />
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            {t.blurb}
          </p>
        </div>

        <nav aria-label="Footer">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
            {t.pages}
          </p>
          <ul className="mt-4 space-y-2.5">
            {[...NAV_LINKS, { href: DEMO_PATH, en: t.demo, hi: t.demo }].map(
              (l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-cream/80 transition-colors hover:text-amber"
                  >
                    {l[lang]}
                  </Link>
                </li>
              )
            )}
          </ul>
        </nav>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
            {t.talk}
          </p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a
                href={SITE.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cream/80 transition-colors hover:text-amber"
              >
                {t.whatsapp}: {SITE.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${SITE.email}`}
                className="text-cream/80 transition-colors hover:text-amber"
              >
                {SITE.email}
              </a>
            </li>
            <li className="text-muted">{SITE.city}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line py-6">
        <p className="text-center font-mono text-[11px] tracking-[0.22em] text-muted">
          --- © {SITE.brand.toUpperCase()} · {t.signoff} ---
        </p>
      </div>
    </footer>
  );
}
