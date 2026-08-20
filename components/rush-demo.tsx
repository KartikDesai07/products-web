"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";
import { Eyebrow, Reveal } from "@/components/reveal";

const TICK_MS = 1050;
const CYCLE = 14;
const BASE_SALE = 11240;

type RushEvent =
  | { t: number; kind: "seat"; table: number }
  | { t: number; kind: "bill"; table: number; amount: number };

// One evening at the counter, on loop.
const TIMELINE: RushEvent[] = [
  { t: 1, kind: "seat", table: 1 },
  { t: 2, kind: "seat", table: 4 },
  { t: 3, kind: "seat", table: 0 },
  { t: 4, kind: "seat", table: 3 },
  { t: 5, kind: "bill", table: 1, amount: 480 },
  { t: 6, kind: "seat", table: 5 },
  { t: 7, kind: "bill", table: 4, amount: 230 },
  { t: 9, kind: "bill", table: 0, amount: 710 },
  { t: 11, kind: "bill", table: 3, amount: 350 },
];

const COPY = {
  en: {
    eyebrow: "Rush hour, handled",
    title1: "Tables fill. Bills fly.",
    title2: "You breathe.",
    body: "Every running table on one screen, every settled bill straight into the day's total. The evening rush stops being a memory test.",
    floor: "FLOOR · 7:42 PM",
    counter: "TODAY'S SALE",
    free: "FREE",
    scribble: "actual Friday feeling",
  },
  hi: {
    eyebrow: "Rush hour? Tension nahi",
    title1: "Table bharte hain. Bill udte hain.",
    title2: "Aap chill karo.",
    body: "Har chalta table ek screen pe, har settle hua bill seedha din ke total me. Shaam ki bheed ab yaaddasht ka test nahi.",
    floor: "FLOOR · SHAAM 7:42",
    counter: "AAJ KA SALE",
    free: "KHAALI",
    scribble: "Friday wali feeling",
  },
} as const;

// Approximate cell centres inside the card, as percentages.
function tablePos(i: number) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { left: `${17 + col * 33}%`, top: `${22 + row * 30}%` };
}

export function RushDemo() {
  const reduced = useReducedMotionSafe();
  const { lang } = useLang();
  const t = COPY[lang];
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setTick((x) => (x + 1) % CYCLE), TICK_MS);
    return () => clearInterval(id);
  }, [reduced]);

  const now = reduced ? 8 : tick;
  const occupied = new Set<number>();
  let sale = 0;
  for (const ev of TIMELINE) {
    if (ev.t > now) continue;
    if (ev.kind === "seat") occupied.add(ev.table);
    else {
      occupied.delete(ev.table);
      sale += ev.amount;
    }
  }
  const flying = reduced
    ? undefined
    : TIMELINE.find(
        (ev): ev is Extract<RushEvent, { kind: "bill" }> =>
          ev.kind === "bill" && ev.t === now
      );

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
      <Reveal className="lg:order-2">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
          {t.title1}
          <br />
          <span className="text-amber">{t.title2}</span>
        </h2>
        <p className="mt-5 max-w-md leading-relaxed text-muted">{t.body}</p>
      </Reveal>

      <Reveal delay={0.15} className="lg:order-1">
        <div className="relative mx-auto w-full max-w-md" aria-hidden>
          <p className="absolute -top-6 left-4 z-10 rotate-[-2deg] font-hand text-base text-chai">
            {t.scribble}
          </p>
          <div className="relative -rotate-[0.6deg] rounded-2xl border border-line bg-ink-2 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
                {t.floor}
              </p>
              <p className="flex items-center gap-1.5 font-mono text-[11px] text-green">
                <span className="blink inline-block h-1.5 w-1.5 rounded-full bg-green" />
                LIVE
              </p>
            </div>

            {/* floor plan */}
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {Array.from({ length: 6 }, (_, i) => {
                const busy = occupied.has(i);
                return (
                  <div
                    key={i}
                    className={`flex h-20 flex-col items-center justify-center rounded-xl border transition-all duration-500 ${
                      busy
                        ? "border-amber/60 bg-ink-3 shadow-[0_0_18px_-6px_rgba(255,173,51,0.5)]"
                        : "border-line bg-ink-2"
                    }`}
                  >
                    <span
                      className={`font-mono text-sm font-bold ${
                        busy ? "text-amber" : "text-muted"
                      }`}
                    >
                      T{i + 1}
                    </span>
                    <span className="mt-1 font-mono text-[9px] tracking-[0.18em] text-muted">
                      {busy ? "●●" : t.free}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* counter bar with running total */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-line bg-ink px-4 py-3">
              <span className="font-mono text-[10px] tracking-[0.22em] text-muted">
                {t.counter}
              </span>
              <motion.span
                key={sale}
                initial={{ scale: reduced ? 1 : 1.15, color: "#7ccb8b" }}
                animate={{ scale: 1, color: "#ffad33" }}
                transition={{ duration: 0.5 }}
                className="font-display text-xl font-bold"
              >
                ₹{(BASE_SALE + sale).toLocaleString("en-IN")}
              </motion.span>
            </div>

            {/* the flying bill */}
            <AnimatePresence>
              {flying && (
                <motion.div
                  key={`${flying.table}-${flying.t}`}
                  initial={{ ...tablePos(flying.table), opacity: 0, scale: 0.6 }}
                  animate={{
                    left: "50%",
                    top: "86%",
                    opacity: [0, 1, 1, 0],
                    scale: [0.6, 1, 1, 0.7],
                    rotate: [0, -6, 4, 0],
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.95, ease: [0.3, 0, 0.4, 1] }}
                  className="paper absolute z-10 -translate-x-1/2 rounded-sm px-2.5 py-1 font-mono text-[11px] font-bold text-paper-ink shadow-lg"
                >
                  ₹{flying.amount}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
