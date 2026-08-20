"use client";

import { Check } from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { PageHero } from "@/components/page-hero";
import { Pricing } from "@/components/pricing";
import { Eyebrow, Reveal } from "@/components/reveal";
import { useLang } from "@/lib/i18n";

const COPY = {
  en: {
    heroEyebrow: "Pricing · straight talk",
    heroTitle: "One-time setup.",
    heroTitleAccent: "Zero monthly rent.",
    heroSub: "Not a subscription, ownership. Exact quote comes in the demo call, in writing.",
    includedEyebrow: "What setup includes",
    includedHeading: "Ready in one go — the whole system",
    included: [
      "Full menu setup (with photos)",
      "GST + FSSAI configuration",
      "Printer setup (58/80mm)",
      "Tables + floor plan mapping",
      "Print-ready QR for every table",
      "Staff logins + roles",
      "On-site/on-call support on go-live day",
      "3 months of free support",
    ],
    transparencyLabel: "NO SURPRISES",
    transparency: [
      "Free cloud tiers are in your own name — your data, your account.",
      "At very heavy usage (lakhs of orders, thousands of photos) the provider's paid upgrades may kick in.",
      "Those exact triggers come to you in writing in the demo — no hidden terms.",
    ],
    ctaTitle: "Need an exact quote?",
    ctaBody: "The demo call gives you a written quote based on your size — no haggling, no hidden charges.",
  },
  hi: {
    heroEyebrow: "Pricing · seedhi baat",
    heroTitle: "Ek baar setup.",
    heroTitleAccent: "Zero monthly rent.",
    heroSub: "Subscription nahi, ownership. Exact quote demo call me, likha hua milta hai.",
    includedEyebrow: "Setup me kya-kya milta hai",
    includedHeading: "Ek baar mein, poora system ready",
    included: [
      "Poora menu setup (photos ke saath)",
      "GST + FSSAI configuration",
      "Printer setup (58/80mm)",
      "Tables + floor plan mapping",
      "Har table ka print-ready QR",
      "Staff logins + roles",
      "Go-live wale din on-site/on-call saath",
      "3 mahine free support",
    ],
    transparencyLabel: "KOI SURPRISE NAHI",
    transparency: [
      "Free cloud tiers aapke naam pe hote hain — aapka data, aapka account.",
      "Bahut heavy usage pe (lakhs of orders, hazaaron photos) provider ke paid upgrade lag sakte hain.",
      "Wo exact triggers demo me likh ke milte hain — koi chhupi hui shart nahi.",
    ],
    ctaTitle: "Exact quote chahiye?",
    ctaBody: "Demo call me size dekh ke likha hua quote milta hai — no haggling, no hidden charges.",
  },
} as const;

export function Content() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <>
      <Nav />
      <main>
        <PageHero
          eyebrow={t.heroEyebrow}
          title={
            <>
              {t.heroTitle} <span className="text-amber">{t.heroTitleAccent}</span>
            </>
          }
          sub={t.heroSub}
        />

        <Pricing showHeader={false} />

        <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal className="max-w-2xl">
            <Eyebrow>{t.includedEyebrow}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-cream sm:text-4xl">
              {t.includedHeading}
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {t.included.map((item, i) => (
              <Reveal key={item} delay={(i % 2) * 0.08}>
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-ink-2 p-5">
                  <Check
                    aria-hidden
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber"
                  />
                  <p className="text-sm leading-relaxed text-cream/90">
                    {item}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <Reveal>
            <div className="paper tear-t tear-b px-7 py-9 font-mono sm:px-10">
              <p className="text-[11px] uppercase tracking-[0.22em] text-paper-mut">
                {t.transparencyLabel}
              </p>
              <div className="receipt-rule mt-4 mb-5" />
              <ul className="space-y-3 font-sans">
                {t.transparency.map((line) => (
                  <li key={line} className="text-sm leading-relaxed text-paper-ink/85">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>

        <CtaBand title={t.ctaTitle} body={t.ctaBody} />
      </main>
      <Footer />
    </>
  );
}
