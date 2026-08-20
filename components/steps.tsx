"use client";

import { useLang } from "@/lib/i18n";
import { Eyebrow, Reveal } from "@/components/reveal";

// A real sequence — the numbers carry information here.
const COPY = {
  en: {
    eyebrow: "How it works",
    title1: "From form to counter,",
    titleAccent: "in just a few days",
    steps: [
      {
        n: "01",
        title: "Demo call",
        body: "Fill the form below. We'll call within 24 hours and walk you through the whole system live — with your own menu.",
      },
      {
        n: "02",
        title: "Setup",
        body: "Menu, GST, printer, tables, staff logins — we configure all of it. You just tell us what you sell.",
      },
      {
        n: "03",
        title: "Go live",
        body: "We're at the counter with you on day one. Staff training included, plus free phone support for 3 months, whenever you need it.",
      },
    ],
  },
  hi: {
    eyebrow: "Kaise shuru kare",
    title1: "Form se counter tak,",
    titleAccent: "kuch hi dino me",
    steps: [
      {
        n: "01",
        title: "Demo call",
        body: "Neeche form bharo. 24 ghante ke andar call karke poora system live dikhate hain — aapke menu ke saath.",
      },
      {
        n: "02",
        title: "Setup",
        body: "Menu, GST, printer, tables, staff logins — sab hum configure karte hain. Aapko sirf batana hai kya-kya bikta hai.",
      },
      {
        n: "03",
        title: "Go live",
        body: "Pehle din counter pe saath. Staff ko training, aur 3 mahine tak free support — phone pe, jab chahiye.",
      },
    ],
  },
} as const;

export function Steps() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="steps" className="border-y border-line bg-ink-2/40">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <Reveal className="max-w-2xl">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
            {t.title1} <span className="text-amber">{t.titleAccent}</span>
          </h2>
        </Reveal>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
          {t.steps.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.12}>
              <li className="relative">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-3xl font-bold text-amber">
                    {step.n}
                  </span>
                  <span
                    aria-hidden
                    className="receipt-rule h-0 flex-1 opacity-40"
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-cream">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {step.body}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
