"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { DEMO_PATH } from "@/lib/site";
import { Reveal } from "@/components/reveal";

const COPY = {
  en: {
    title: "Want to see it running at your own counter?",
    body: "Book a free demo — a call within 24 hours, with your menu loaded in.",
    cta: "Book a free demo",
  },
  hi: {
    title: "Apne cafe pe chalte hue dekhna hai?",
    body: "Free demo book karo — 24 ghante me call, aapke menu ke saath.",
    cta: "Free demo book karo",
  },
} as const;

/** Bottom-of-page conversion band, shared by all inner pages. */
export function CtaBand({
  title,
  body,
}: {
  title?: string;
  body?: string;
}) {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section className="relative overflow-hidden border-t border-line">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,173,51,0.12),transparent)]"
      />
      <Reveal className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-cream sm:text-4xl">
          {title ?? t.title}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted">{body ?? t.body}</p>
        <Link
          href={DEMO_PATH}
          className="mt-8 inline-block rounded-full bg-amber px-8 py-3.5 text-base font-semibold text-ink shadow-[0_12px_40px_-12px_rgba(255,173,51,0.55)] transition-transform hover:scale-[1.05] active:scale-[0.98]"
        >
          {t.cta}
        </Link>
      </Reveal>
    </section>
  );
}
