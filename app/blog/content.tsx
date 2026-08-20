"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatPostDate, POSTS } from "@/lib/blog";
import { CtaBand } from "@/components/cta-band";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { PageHero } from "@/components/page-hero";
import { Reveal } from "@/components/reveal";
import { useLang } from "@/lib/i18n";

const COPY = {
  en: {
    eyebrow: "Counter Notes · Blog",
    title1: "For everyone running a cafe,",
    titleAccent: "the stuff that actually matters",
    sub: "POS, QR ordering, GST, printers — straight-up articles on the things that come up at the counter every day. No jargon, no filler.",
    read: "Read",
    note: "Articles are written in Hinglish — the language of the counter.",
  },
  hi: {
    eyebrow: "Counter Notes · Blog",
    title1: "Cafe chalane walon ke liye,",
    titleAccent: "kaam ki baatein",
    sub: "POS, QR ordering, GST, printers — jo cheezein counter pe roz kaam aati hain, unpe seedhe-saadhe articles. Koi jargon nahi, koi bakwaas nahi.",
    read: "Padho",
    note: "Articles Hinglish me hain — counter ki bhaasha.",
  },
} as const;

function PostCard({
  slug,
  title,
  excerpt,
  date,
  readMins,
  tag,
  featured = false,
  readLabel,
}: (typeof POSTS)[number] & { featured?: boolean; readLabel: string }) {
  return (
    <Link
      href={`/blog/${slug}`}
      className={`group flex h-full flex-col rounded-2xl border border-line bg-ink-2 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-amber/50 ${
        featured ? "md:col-span-2 md:p-9" : ""
      }`}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber">
        {tag}
        <span className="mx-2 text-muted" aria-hidden>
          ·
        </span>
        <span className="text-muted">
          {formatPostDate(date)} · {readMins} min
        </span>
      </p>
      <h2
        className={`mt-4 font-display font-bold tracking-tight text-cream ${
          featured ? "text-2xl sm:text-4xl" : "text-xl sm:text-2xl"
        }`}
      >
        {title}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        {excerpt}
      </p>
      <span className="mt-auto flex items-center gap-2 pt-6 text-sm font-semibold text-amber">
        {readLabel}
        <ArrowRight
          aria-hidden
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}

export function Content() {
  const { lang } = useLang();
  const t = COPY[lang];
  const [featured, ...rest] = POSTS;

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
        >
          <p className="mt-1 font-mono text-xs text-muted">{t.note}</p>
        </PageHero>
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal className="md:col-span-2">
              <PostCard {...featured} featured readLabel={t.read} />
            </Reveal>
            {rest.map((post, i) => (
              <Reveal key={post.slug} delay={0.08 + (i % 2) * 0.08}>
                <PostCard {...post} readLabel={t.read} />
              </Reveal>
            ))}
          </div>
        </section>
        <CtaBand />
      </main>
      <Footer />
    </>
  );
}
