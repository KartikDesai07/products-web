"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  Hash,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { PageHero } from "@/components/page-hero";
import { QrDemo } from "@/components/qr-demo";
import { Eyebrow, Reveal } from "@/components/reveal";
import { useLang } from "@/lib/i18n";
import { DEMO_PATH } from "@/lib/site";
import { QR_MENU_COPY } from "./qr-menu-copy";

// Icons are language-independent — indexed in the same order as
// QR_MENU_COPY.<lang>.benefits.items.
const BENEFIT_ICONS = [Users, CheckCircle2, TrendingUp, Hash, Clock3, RefreshCw] as const;

export function Content() {
  const { lang } = useLang();
  const t = QR_MENU_COPY[lang];

  return (
    <>
      <Nav />
      <main>
        <PageHero
          eyebrow={t.hero.eyebrow}
          title={
            <>
              {t.hero.title1}
              <br />
              <span className="text-amber">{t.hero.titleAccent}</span>
            </>
          }
          sub={t.hero.sub}
        >
          <Link
            href={DEMO_PATH}
            className="mt-8 inline-block rounded-full bg-amber px-7 py-3.5 text-base font-semibold text-ink shadow-[0_12px_40px_-12px_rgba(255,173,51,0.55)] transition-transform hover:scale-[1.05] active:scale-[0.98]"
          >
            {t.hero.cta}
          </Link>
        </PageHero>

        <section className="border-y border-line bg-ink-2/40">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <Reveal className="text-center">
              <Eyebrow>{t.demo.eyebrow}</Eyebrow>
              <p className="mx-auto mt-4 max-w-xl text-muted">{t.demo.sub}</p>
            </Reveal>
            <Reveal delay={0.15} className="mt-12 flex justify-center">
              <QrDemo />
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
          <Reveal>
            <Eyebrow>{t.steps.eyebrow}</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
              {t.steps.titleLead}
              <span className="text-amber">{t.steps.titleAccent}</span>
            </h2>
          </Reveal>

          <ol className="mt-12 space-y-8">
            {t.steps.items.map((step, i) => (
              <Reveal key={step.n} delay={i * 0.08}>
                <li className="flex gap-5">
                  <span className="shrink-0 font-mono text-2xl font-bold text-amber">
                    {step.n}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-bold text-cream">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {step.body}
                    </p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-ink-2/40">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <Reveal className="max-w-2xl">
              <Eyebrow>{t.benefits.eyebrow}</Eyebrow>
              <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
                {t.benefits.title}
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {t.benefits.items.map((b, i) => {
                const Icon = BENEFIT_ICONS[i];
                return (
                  <Reveal key={b.title} delay={(i % 3) * 0.08}>
                    <div className="h-full rounded-2xl border border-line bg-ink-2 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-chai/60">
                      <Icon
                        aria-hidden
                        className="h-6 w-6 text-amber"
                        strokeWidth={1.75}
                      />
                      <h3 className="mt-4 font-display text-lg font-bold text-cream">
                        {b.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {b.body}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
          <Reveal>
            <aside className="paper tear-t tear-b px-6 py-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-deep">
                {t.honesty.label}
              </p>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-paper-ink/85">
                <p>{t.honesty.p1}</p>
                <p>{t.honesty.p2}</p>
              </div>
            </aside>
          </Reveal>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          <Reveal>
            <Eyebrow>{t.faq.eyebrow}</Eyebrow>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-cream sm:text-4xl">
              {t.faq.title}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <dl className="mt-10 divide-y divide-line">
              {t.faq.items.map((f) => (
                <div key={f.q} className="py-5">
                  <dt className="font-display text-lg font-semibold text-cream">
                    {f.q}
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">
                    {f.a}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>

        <CtaBand title={t.cta.title} body={t.cta.body} />
      </main>
      <Footer />
    </>
  );
}
