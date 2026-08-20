"use client";

import { CtaBand } from "@/components/cta-band";
import { Footer } from "@/components/footer";
import { FeatureGroups } from "@/components/features-groups";
import { Nav } from "@/components/nav";
import { PageHero } from "@/components/page-hero";
import { useLang } from "@/lib/i18n";

const COPY = {
  en: {
    eyebrow: "Features · everything the counter needs",
    title1: "One system,",
    titleAccent: "your whole business",
    sub: "From billing to reports — the work that's scattered across 3-4 different tools right now, all in one POS. The full list is below, group by group.",
  },
  hi: {
    eyebrow: "Features · sab kuch jo counter pe chahiye",
    title1: "Ek system,",
    titleAccent: "poora dhandha",
    sub: "Billing se leke reports tak — jo kaam abhi 3-4 alag jagah bikhra hai, wo sab ek POS me. Neeche poori list hai, group-wise.",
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
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title1} <span className="text-amber">{t.titleAccent}</span>
            </>
          }
          sub={t.sub}
        />
        <FeatureGroups />
        <CtaBand />
      </main>
      <Footer />
    </>
  );
}
