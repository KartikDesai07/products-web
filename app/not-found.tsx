"use client";

import Link from "next/link";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { useLang } from "@/lib/i18n";

const COPY = {
  en: {
    label: "ERROR SLIP",
    body: "This item isn't on the menu. The page may have been taken off, or the link's a bit off.",
    cta: "Back to the counter",
    signoff: "--- THANK YOU ---",
  },
  hi: {
    label: "ERROR SLIP",
    body: "Ye item menu me nahi hai. Ho sakta hai page hat gaya ho, ya link galat type hua ho.",
    cta: "Wapas counter pe chalo",
    signoff: "--- DHANYAVAAD ---",
  },
} as const;

export default function NotFound() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <>
      <Nav />
      <main className="flex min-h-[70vh] items-center justify-center px-4 pt-24">
        <div className="paper tear-t tear-b w-full max-w-sm px-7 py-9 text-center font-mono">
          <p className="text-[11px] tracking-[0.28em] text-paper-mut">
            {t.label}
          </p>
          <p className="mt-4 font-display text-6xl font-extrabold text-paper-ink">
            404
          </p>
          <div className="receipt-rule my-5" />
          <p className="text-sm leading-relaxed text-paper-ink/80">
            {t.body}
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-amber-deep px-6 py-2.5 font-sans text-sm font-semibold text-paper transition-transform hover:scale-[1.04]"
          >
            {t.cta}
          </Link>
          <p className="mt-5 text-[10px] tracking-[0.18em] text-paper-mut">
            {t.signoff}
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
