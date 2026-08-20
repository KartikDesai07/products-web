"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { QrDemo } from "@/components/qr-demo";
import { Eyebrow, Reveal } from "@/components/reveal";

const COPY = {
  en: {
    eyebrow: "New · Table QR ordering",
    title1: "QR on the table.",
    titleAccent: "Order straight to the counter.",
    body: "Every table gets its own QR code. The customer scans it, browses the menu on their phone, places the order — and it lands on your POS as a request, instantly. No more waving down the waiter.",
    points: [
      "Opens on the customer's phone — no app download",
      "Order arrives as a REQUEST first — you accept it",
      "Accept it and the KOT goes straight to the kitchen",
      "Every order carries the table number — zero guesswork",
    ],
    link: "Everything about QR ordering",
  },
  hi: {
    eyebrow: "Naya · Table QR ordering",
    title1: "Table pe QR.",
    titleAccent: "Order seedha counter pe.",
    body: "Har table ka apna QR code. Customer scan kare, menu phone pe dekhe, order lagaye — aapke POS pe turant request aa jaati hai. Waiter ko bulane ka wait khatam.",
    points: [
      "Customer ke phone pe khulta hai — koi app download nahi",
      "Order pehle REQUEST banke aata hai — accept aap karte ho",
      "Accept karte hi KOT seedha kitchen me",
      "Har order ke saath table number, guesswork zero",
    ],
    link: "QR ordering ke bare me sab kuch",
  },
} as const;

export function QrSection() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="qr" className="relative overflow-hidden border-y border-line bg-ink-2/40">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
            {t.title1}
            <br />
            <span className="text-amber">{t.titleAccent}</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted">{t.body}</p>
          <ul className="mt-6 space-y-2.5">
            {t.points.map((point) => (
              <li key={point} className="flex gap-3 text-sm text-cream/85">
                <span aria-hidden className="mt-0.5 text-amber">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
          <Link
            href="/qr-menu"
            className="mt-8 inline-flex items-center gap-2 font-semibold text-amber transition-colors hover:text-cream"
          >
            {t.link}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </Reveal>

        <Reveal delay={0.15}>
          <QrDemo />
        </Reveal>
      </div>
    </section>
  );
}
