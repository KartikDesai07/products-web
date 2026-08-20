"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  LayoutGrid,
  MessageCircle,
  Printer,
  Receipt,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Eyebrow, Reveal } from "@/components/reveal";

type Feature = {
  icon: LucideIcon;
  en: { title: string; body: string };
  hi: { title: string; body: string };
  wide?: boolean;
  paper?: boolean;
};

const FEATURES: Feature[] = [
  {
    icon: Zap,
    en: {
      title: "Billed in 3 seconds",
      body: "Tap the product grid, cart's ready, print. Even the evening rush doesn't slow the line — cash, online, split, every payment mode.",
    },
    hi: {
      title: "3 second me bill",
      body: "Product grid pe tap, cart ready, print. Evening rush me bhi line nahi rukti — cash, online, split, sab payment modes.",
    },
    wide: true,
  },
  {
    icon: Printer,
    en: {
      title: "KOT straight to the kitchen",
      body: "The moment an order's placed, the kitchen ticket prints. No more running back and forth for the waiter.",
    },
    hi: {
      title: "KOT seedha kitchen me",
      body: "Order lagte hi kitchen ticket print. Waiter ke chakkar khatam.",
    },
    paper: true,
  },
  {
    icon: LayoutGrid,
    en: {
      title: "Tables + floor plan",
      body: "Live status for every table — free, running order, bill pending. Reservations happen right here too.",
    },
    hi: {
      title: "Tables + floor plan",
      body: "Har table ka live status — khaali, running order, bill pending. Reservations bhi yahi se.",
    },
  },
  {
    icon: Wallet,
    en: {
      title: "Customer khata (credit ledger)",
      body: "The credit diary, now in the app. Dues, payment history, visit record — searchable by mobile number.",
    },
    hi: {
      title: "Customer khata",
      body: "Udhaar ki diary ab app me. Dues, payment history, visit record — mobile number se search.",
    },
    paper: true,
  },
  {
    icon: Receipt,
    en: {
      title: "GST + FSSAI ready",
      body: "Inclusive or exclusive GST, FSSAI number on the bill, 58mm/80mm thermal print — all configurable.",
    },
    hi: {
      title: "GST + FSSAI ready",
      body: "Inclusive ya exclusive GST, FSSAI number bill pe, 58mm/80mm thermal print — sab configurable.",
    },
  },
  {
    icon: BarChart3,
    en: {
      title: "Reports that actually help",
      body: "Today's sales, best-selling items, payment-mode breakdown, dues summary — one tap away.",
    },
    hi: {
      title: "Reports jo kaam aaye",
      body: "Din ka sale, best-selling items, payment-mode breakdown, dues summary — ek tap pe.",
    },
  },
  {
    icon: MessageCircle,
    en: {
      title: "Bills over WhatsApp",
      body: "Send the customer their receipt as a WhatsApp link — save paper, keep the record.",
    },
    hi: {
      title: "WhatsApp pe bill",
      body: "Customer ko receipt WhatsApp link se bhejo — paper bache, record rahe.",
    },
  },
  {
    icon: ShieldCheck,
    en: {
      title: "Every void, accounted for",
      body: "Admin/staff roles and a void trail — who, what, when. All on record, zero leakage.",
    },
    hi: {
      title: "Har void ka hisaab",
      body: "Admin/staff roles aur void trail — kaun, kya, kab. Sab record me, koi leakage nahi.",
    },
  },
];

const COPY = {
  en: {
    eyebrow: "Everything at the counter",
    heading: "One app. The whole cafe.",
    sub: "From billing to the kitchen, tables to khata — the work that currently happens across 3 separate registers, on one screen.",
    link: "See the full feature list",
  },
  hi: {
    eyebrow: "Sab kuch counter pe",
    heading: "Ek app. Poora cafe.",
    sub: "Billing se leke kitchen, tables se leke khata — jo kaam abhi 3 alag registers me hota hai, wo ek screen pe.",
    link: "Poori feature list dekho",
  },
} as const;

export function Features() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <Reveal>
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
          {t.heading}
        </h2>
        <p className="mt-4 max-w-xl text-muted">{t.sub}</p>
      </Reveal>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {FEATURES.map((f, i) => (
          <Reveal
            key={f.en.title}
            delay={(i % 3) * 0.08}
            className={f.wide ? "md:col-span-2" : ""}
          >
            <div
              className={`group h-full rounded-2xl p-6 transition-all duration-300 ${
                f.paper
                  ? "paper tear-b pb-8 hover:-translate-y-1"
                  : "border border-line bg-ink-2 hover:-translate-y-1 hover:border-chai/60"
              }`}
            >
              <f.icon
                aria-hidden
                className={`h-6 w-6 ${f.paper ? "text-amber-deep" : "text-amber"}`}
                strokeWidth={1.75}
              />
              <h3
                className={`mt-4 font-display text-xl font-bold ${
                  f.paper ? "text-paper-ink" : "text-cream"
                }`}
              >
                {f[lang].title}
              </h3>
              <p
                className={`mt-2 text-sm leading-relaxed ${
                  f.paper ? "text-paper-ink/75" : "text-muted"
                }`}
              >
                {f[lang].body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1}>
        <Link
          href="/features"
          className="mt-10 inline-flex items-center gap-2 font-semibold text-amber transition-colors hover:text-cream"
        >
          {t.link}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </Reveal>
    </section>
  );
}
