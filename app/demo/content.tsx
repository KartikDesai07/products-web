"use client";

import { LeadForm } from "@/components/lead-form";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { Eyebrow, Reveal } from "@/components/reveal";
import { useLang } from "@/lib/i18n";
import { SITE } from "@/lib/site";

const COPY = {
  en: {
    steps: [
      { num: "01", label: "We call within 24 hours" },
      { num: "02", label: "Live demo with your own menu" },
      { num: "03", label: "Like what you see? Lock a setup date" },
    ],
    hurryEyebrow: "In a hurry?",
    hurryBody:
      "Don't want to wait for a call? Message us straight on WhatsApp — we reply right there.",
    hurryCta: "Message us on WhatsApp",
  },
  hi: {
    steps: [
      { num: "01", label: "24 ghante me call" },
      { num: "02", label: "Aapke menu ke saath live demo" },
      { num: "03", label: "Pasand aaye to setup date fix" },
    ],
    hurryEyebrow: "Jaldi hai?",
    hurryBody:
      "Call ka wait nahi karna? Seedha WhatsApp pe likho, hum wahin revert karte hain.",
    hurryCta: "WhatsApp pe message karo",
  },
} as const;

export function Content() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <>
      <Nav />
      <main>
        <div className="pt-10">
          <LeadForm titleAs="h1" />
        </div>

        <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
          <Reveal className="grid gap-4 border-t border-line pt-14 sm:grid-cols-3">
            {t.steps.map((s) => (
              <div key={s.num} className="text-center">
                <p className="font-mono text-xs tracking-[0.3em] text-amber">
                  {s.num}
                </p>
                <p className="mt-2 text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </Reveal>
        </section>

        <section className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
          <Reveal className="rounded-2xl border border-line bg-ink-2 px-6 py-12 text-center">
            <Eyebrow>{t.hurryEyebrow}</Eyebrow>
            <p className="mx-auto mt-3 max-w-sm text-muted">{t.hurryBody}</p>
            <a
              href={SITE.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block rounded-full border border-line px-6 py-3 text-sm font-semibold text-cream transition-colors hover:border-amber"
            >
              {t.hurryCta}
            </a>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
