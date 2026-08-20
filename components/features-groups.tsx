"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/reveal";
import { GROUPS, type Feature, type Group } from "@/components/features-groups-copy";

const REVEAL_DELAY_STEP = 0.06;

function FeatureRow({ icon: Icon, title, body, link, paper }: Feature & { paper?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <Icon
        aria-hidden
        className={`mt-0.5 h-5 w-5 shrink-0 ${paper ? "text-amber-deep" : "text-amber"}`}
        strokeWidth={1.75}
      />
      <div>
        <p className={`font-semibold ${paper ? "text-paper-ink" : "text-cream"}`}>
          {title}
        </p>
        <p
          className={`mt-1 text-sm leading-relaxed ${
            paper ? "text-paper-ink/75" : "text-muted"
          }`}
        >
          {body}
          {link && (
            <>
              {" "}
              <Link
                href={link.href}
                className="inline-flex items-center gap-1 font-semibold text-amber hover:text-cream"
              >
                {link.label}
                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** One KOT-ticket group: mono label + receipt-rule flourish, intro, then a 2-col feature grid. */
export function GroupSection({ group }: { group: Group }) {
  const { code, label, intro, paper, items } = group;
  return (
    <div
      className={`rounded-2xl p-7 sm:p-9 ${
        paper ? "paper tear-b pb-10" : "border border-line bg-ink-2"
      }`}
    >
      <p
        className={`font-mono text-xs tracking-[0.22em] uppercase ${
          paper ? "text-amber-deep" : "text-amber"
        }`}
      >
        {code}{" "}
        <span aria-hidden className={paper ? "text-paper-mut" : "text-muted"}>
          ·
        </span>{" "}
        {label}
      </p>
      <div className={`receipt-rule mt-3 ${paper ? "" : "opacity-40"}`} />
      <p
        className={`mt-4 text-sm leading-relaxed ${
          paper ? "text-paper-ink/75" : "text-muted"
        }`}
      >
        {intro}
      </p>
      <div className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {items.map((item) => (
          <FeatureRow key={item.title} {...item} paper={paper} />
        ))}
      </div>
    </div>
  );
}

/** The full bilingual feature list — every KOT-ticket group, scroll-revealed in order. */
export function FeatureGroups() {
  const { lang } = useLang();
  const groups = GROUPS[lang];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <div className="flex flex-col gap-6">
        {groups.map((group, i) => (
          <Reveal key={group.code} delay={i * REVEAL_DELAY_STEP}>
            <GroupSection group={group} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
