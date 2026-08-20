"use client";

import { motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import type { ReactNode } from "react";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Inner-page opener: eyebrow + display title + optional sub, load-animated. */
export function PageHero({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  sub?: string;
  children?: ReactNode;
}) {
  const reduced = useReducedMotionSafe();
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 26 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: EASE_OUT },
  });

  return (
    <section className="relative overflow-hidden pt-32 pb-14 sm:pt-36">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-44 left-1/2 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(201,138,75,0.14),transparent)]"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.p
          {...rise(0.05)}
          className="font-mono text-[11px] sm:text-xs tracking-[0.28em] uppercase text-amber"
        >
          {eyebrow}
        </motion.p>
        <motion.h1
          {...rise(0.15)}
          className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-cream sm:text-6xl"
        >
          {title}
        </motion.h1>
        {sub && (
          <motion.p
            {...rise(0.3)}
            className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg"
          >
            {sub}
          </motion.p>
        )}
        {children && <motion.div {...rise(0.45)}>{children}</motion.div>}
      </div>
    </section>
  );
}
