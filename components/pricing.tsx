"use client";

import Link from "next/link";
import { Check, X } from "lucide-react";
import { Eyebrow, Reveal } from "@/components/reveal";
import { useLang } from "@/lib/i18n";
import { DEMO_PATH, PROMO, SITE } from "@/lib/site";

const COPY = {
  en: {
    eyebrow: "Straight talk, no fine print",
    heading1: "Monthly rent?",
    headingAccent: "Zero.",
    sub: "Subscription POS charges fees every year — whether you use it or not. We set it up once, and the system is yours.",
    themLabel: "Subscription POS",
    themTitle: "Rent, every single year",
    them: [
      "₹10,000–15,000 every single year",
      "Forget to renew and the system shuts down",
      "Your data sits on their server, on their terms",
      "Need a feature? Upgrade your plan",
    ],
    usTitle: "One-time setup,",
    usTitleAccent: "₹0/month",
    us: [
      "One-time setup — that's it. No monthly rent",
      "Your data, in your own account",
      "3 months of free support + staff training",
      "Every feature from day one — no plan-locking",
    ],
    cta: "See setup pricing — free demo",
    finePrint:
      "* The system runs on free cloud tiers that are in your own name. At very heavy usage (lakhs of orders, thousands of photos) the cloud provider's paid upgrades may kick in — we walk you through those triggers transparently in the demo, no surprises.",
  },
  hi: {
    eyebrow: "Seedhi baat, no fine print",
    heading1: "Monthly rent?",
    headingAccent: "Zero.",
    sub: "Subscription POS har saal fees leta hai — chahe aap use karo ya na karo. Hum ek baar setup karte hain, system aapka ho jata hai.",
    themLabel: "Subscription POS",
    themTitle: "Har saal ka kiraya",
    them: [
      "₹10,000–15,000 har saal, har saal",
      "Renewal bhoolo to system band",
      "Data unke server pe, unki shart pe",
      "Feature chahiye? Upgrade plan lo",
    ],
    usTitle: "Ek baar setup,",
    usTitleAccent: "₹0/month",
    us: [
      "One-time setup — bas. Koi monthly rent nahi",
      "Aapka data aapke apne account me",
      "3 mahine free support + staff training",
      "Sab features din ek se — koi plan-locking nahi",
    ],
    cta: "Setup price jaano — free demo",
    finePrint:
      "* System free cloud tiers pe chalta hai jo aapke naam pe hote hain. Bahut heavy usage pe (lakhs of orders, hazaaron photos) cloud provider ke paid upgrades lag sakte hain — wo triggers hum demo me transparently batate hain, koi surprise nahi.",
  },
} as const;

/** showHeader=false lets /pricing embed just the comparison (its PageHero already carries the headline). */
export function Pricing({ showHeader = true }: { showHeader?: boolean }) {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="pricing" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      {showHeader && (
        <Reveal className="max-w-2xl">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
            {t.heading1} <span className="text-amber">{t.headingAccent}</span>
          </h2>
          <p className="mt-4 text-muted">{t.sub}</p>
        </Reveal>
      )}

      <div className={`grid gap-4 md:grid-cols-2 ${showHeader ? "mt-12" : ""}`}>
        <Reveal>
          <div className="h-full rounded-2xl border border-line bg-ink-2/50 p-7">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted">
              {t.themLabel}
            </p>
            <p className="mt-3 font-display text-3xl font-bold text-muted">
              {t.themTitle}
            </p>
            <ul className="mt-6 space-y-3">
              {t.them.map((line) => (
                <li key={line} className="flex gap-3 text-sm text-muted">
                  <X aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted/60" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="relative h-full rounded-2xl border border-amber/50 bg-ink-2 p-7 shadow-[0_0_60px_-18px_rgba(255,173,51,0.35)]">
            {PROMO.enabled && (
              <div aria-hidden className="sticker absolute -right-3 -top-5 h-20 w-20 rotate-12 p-2 font-mono text-[9px] font-extrabold leading-tight tracking-wider">
                {lang === "en" ? PROMO.stickerEn : PROMO.stickerHi}
              </div>
            )}
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber">
              {SITE.brand}
            </p>
            <p className="mt-3 font-display text-3xl font-bold text-cream">
              {t.usTitle} <span className="text-amber">{t.usTitleAccent}</span>
            </p>
            <ul className="mt-6 space-y-3">
              {t.us.map((line) => (
                <li key={line} className="flex gap-3 text-sm text-cream/90">
                  <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                  {line}
                </li>
              ))}
            </ul>
            <Link
              href={DEMO_PATH}
              className="mt-8 inline-block rounded-full bg-amber px-6 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.04] active:scale-[0.98]"
            >
              {t.cta}
            </Link>
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.2}>
        <p className="mt-6 font-mono text-[11px] leading-relaxed tracking-wide text-muted/80">
          {t.finePrint}
        </p>
      </Reveal>
    </section>
  );
}
