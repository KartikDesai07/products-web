import type { ComponentType, ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { formatPostDate, getPost, POSTS } from "@/lib/blog";
import {
  HinglishNote,
  MoreReadingLabel,
} from "@/components/blog/article-chrome";
import { ReadingProgress } from "@/components/blog/progress";
import { CtaBand } from "@/components/cta-band";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import QrMenuOrderingGuide from "@/components/blog/posts/qr-menu-ordering-guide";
import CafePosKaiseChune from "@/components/blog/posts/cafe-pos-kaise-chune";
import GstBillingBasics from "@/components/blog/posts/gst-billing-restaurant-basics";
import ThermalPrinterGuide from "@/components/blog/posts/thermal-printer-58mm-vs-80mm";

const CONTENT: Record<string, ComponentType> = {
  "qr-menu-ordering-guide": QrMenuOrderingGuide,
  "cafe-pos-kaise-chune": CafePosKaiseChune,
  "gst-billing-restaurant-basics": GstBillingBasics,
  "thermal-printer-58mm-vs-80mm": ThermalPrinterGuide,
};

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPost({
  params,
}: PageProps<"/blog/[slug]">): Promise<ReactNode> {
  const { slug } = await params;
  const post = getPost(slug);
  const Body = CONTENT[slug];
  if (!post || !Body) notFound();

  const related = POSTS.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <>
      <Nav />
      <ReadingProgress />
      <main className="mx-auto max-w-2xl px-4 pt-32 sm:px-6 sm:pt-36">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-muted transition-colors hover:text-amber"
        >
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
          Counter Notes
        </Link>

        <header className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber">
            {post.tag}
            <span className="mx-2 text-muted" aria-hidden>
              ·
            </span>
            <span className="text-muted">
              {formatPostDate(post.date)} · {post.readMins} min read
            </span>
          </p>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-cream sm:text-5xl">
            {post.title}
          </h1>
          <HinglishNote />
          <div className="receipt-rule mt-8 opacity-50" aria-hidden />
        </header>

        <article className="mt-10 pb-8">
          <Body />
        </article>

        <aside className="border-t border-line py-12">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted">
            <MoreReadingLabel />
          </p>
          <ul className="mt-5 space-y-4">
            {related.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/blog/${p.slug}`}
                  className="group flex items-baseline justify-between gap-4"
                >
                  <span className="font-display text-lg font-bold text-cream transition-colors group-hover:text-amber">
                    {p.title}
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="h-4 w-4 shrink-0 self-center text-amber transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </main>
      <CtaBand />
      <Footer />
    </>
  );
}
