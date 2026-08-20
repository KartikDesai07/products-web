"use client";

import { useLang } from "@/lib/i18n";

/** Bits of article-page chrome that need the visitor's language. */
export function MoreReadingLabel() {
  const { lang } = useLang();
  return <>{lang === "en" ? "More reading" : "Aur padho"}</>;
}

/** Small chip telling EN readers the article body is deliberately Hinglish. */
export function HinglishNote() {
  const { lang } = useLang();
  return (
    <p className="mt-4 inline-block rounded-full border border-line px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-muted">
      {lang === "en"
        ? "WRITTEN IN HINGLISH — THE LANGUAGE OF THE COUNTER"
        : "HINGLISH ME LIKHA — COUNTER KI BHAASHA"}
    </p>
  );
}
