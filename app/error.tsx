"use client";

/** Route-level error slip — bilingual-agnostic on purpose (must never throw itself). */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink px-4">
      <div className="paper tear-t tear-b w-full max-w-sm px-7 py-9 text-center font-mono">
        <p className="text-[11px] tracking-[0.28em] text-paper-mut">
          ERROR SLIP
        </p>
        <p className="mt-4 font-display text-4xl font-extrabold text-paper-ink">
          Oops.
        </p>
        <div className="receipt-rule my-5" />
        <p className="text-sm leading-relaxed text-paper-ink/80">
          Kuch toot gaya — something broke on our side. Ek baar phir try
          kariye.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-amber-deep px-6 py-2.5 font-sans text-sm font-semibold text-paper transition-transform hover:scale-[1.04]"
        >
          Try again / Phir se
        </button>
      </div>
    </main>
  );
}
