"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang, type Lang } from "@/lib/i18n";
import { BellRing, Check, ChefHat } from "lucide-react";

const DEMO_COPY = {
  en: {
    scan: "SCAN & ORDER",
    sending: "Order is on its way to the counter…",
    confirmed: "Order confirmed ✓",
    cooking: "COOKING IN THE KITCHEN",
    idle: "NO NEW REQUESTS RIGHT NOW",
    newOrder: "TABLE 6 · NEW ORDER",
    accept: "TAP TO ACCEPT",
    kotSent: "KOT IN THE KITCHEN ✓",
  },
  hi: {
    scan: "SCAN & ORDER",
    sending: "Order counter pe ja raha hai…",
    confirmed: "Order confirm ✓",
    cooking: "KITCHEN ME BAN RAHA HAI",
    idle: "ABHI KOI NAYA REQUEST NAHI",
    newOrder: "TABLE 6 · NAYA ORDER",
    accept: "ACCEPT KARO",
    kotSent: "KOT KITCHEN ME ✓",
  },
} as const;

const TICK_MS = 850;
const CYCLE = 11;
// tick timeline: 0-1 QR idle · 2 menu opens · 3-4 items add · 5 sending ·
// 6 request lands on counter · 7 accepted · 8-10 hold, then loop
const MENU_AT = 2;
const SEND_AT = 5;
const ARRIVE_AT = 6;
const ACCEPT_AT = 7;

const CART = [
  { qty: 2, name: "Adrak Chai", price: 40 },
  { qty: 2, name: "Samosa", price: 30 },
] as const;
const CART_TOTAL = 70;

// Stylized (non-scannable) QR pattern — fixed so SSR/client markup match.
const QR_ROWS = [
  "11111010111",
  "10001011001",
  "10101010101",
  "10001001101",
  "11111010111",
  "00100110010",
  "11010101011",
  "00111001100",
  "11111011010",
  "10001010110",
  "11111001011",
];

function QrCode() {
  return (
    <div className="grid grid-cols-11 gap-[2px]" aria-hidden>
      {QR_ROWS.flatMap((row, r) =>
        row.split("").map((cell, c) => (
          <span
            key={`${r}-${c}`}
            className={`aspect-square w-full rounded-[1px] ${
              cell === "1" ? "bg-paper-ink" : "bg-transparent"
            }`}
          />
        ))
      )}
    </div>
  );
}

function PhoneScreen({ tick, lang }: { tick: number; lang: Lang }) {
  const d = DEMO_COPY[lang];
  const view =
    tick < MENU_AT
      ? "qr"
      : tick < SEND_AT
        ? "menu"
        : tick < ACCEPT_AT
          ? "sent"
          : "confirmed";
  const added = Math.min(Math.max(tick - MENU_AT, 0), CART.length);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={view === "menu" ? `menu` : view}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3 }}
        className="flex h-full flex-col"
      >
        {view === "qr" && (
          <div className="paper flex flex-1 flex-col justify-center rounded-lg px-4 py-4 text-center font-mono">
            <p className="text-[10px] tracking-[0.3em] text-paper-mut">TABLE 6</p>
            <div className="mx-auto my-3 w-24">
              <QrCode />
            </div>
            <p className="text-[10px] tracking-[0.22em] text-paper-ink">
              {d.scan}
            </p>
          </div>
        )}

        {view === "menu" && (
          <div className="flex flex-1 flex-col">
            <p className="font-mono text-[10px] tracking-[0.22em] text-muted">
              MENU · TABLE 6
            </p>
            <div className="mt-2 space-y-1.5">
              {CART.map((item, i) => (
                <div
                  key={item.name}
                  className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                    i < added ? "bg-ink-3 text-cream" : "bg-ink-2 text-muted"
                  }`}
                >
                  <span>{item.name}</span>
                  <span className="font-mono">
                    {i < added ? (
                      <span className="text-amber">{item.qty}×</span>
                    ) : (
                      "+"
                    )}
                  </span>
                </div>
              ))}
            </div>
            <div
              className={`mt-auto rounded-full py-2 text-center text-xs font-semibold transition-colors ${
                added === CART.length
                  ? "bg-amber text-ink"
                  : "bg-ink-3 text-muted"
              }`}
            >
              Order bhejo · ₹{added === 0 ? 0 : added === 1 ? 40 : CART_TOTAL}
            </div>
          </div>
        )}

        {view === "sent" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <span className="blink h-2 w-2 rounded-full bg-amber" />
            <p className="text-xs text-cream">{d.sending}</p>
            <p className="font-mono text-[10px] tracking-[0.18em] text-muted">
              TABLE 6 · 2 ITEMS · ₹{CART_TOTAL}
            </p>
          </div>
        )}

        {view === "confirmed" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green/20">
              <Check aria-hidden className="h-4 w-4 text-green" />
            </span>
            <p className="text-xs font-semibold text-cream">{d.confirmed}</p>
            <p className="font-mono text-[10px] tracking-[0.18em] text-muted">
              {d.cooking}
            </p>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function CounterPanel({ tick, lang }: { tick: number; lang: Lang }) {
  const d = DEMO_COPY[lang];
  const state = tick < ARRIVE_AT ? "idle" : tick < ACCEPT_AT ? "request" : "done";

  return (
    <div className="w-full max-w-xs rounded-2xl border border-line bg-ink-2 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
          COUNTER · REQUESTS
        </p>
        <p className="flex items-center gap-1.5 font-mono text-[11px] text-green">
          <span className="blink inline-block h-1.5 w-1.5 rounded-full bg-green" />
          LIVE
        </p>
      </div>

      <div className="mt-3 min-h-[132px]">
        <AnimatePresence mode="wait" initial={false}>
          {state === "idle" ? (
            <motion.p
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pt-10 text-center font-mono text-[11px] tracking-[0.18em] text-muted"
            >
              {d.idle}
            </motion.p>
          ) : (
            <motion.div
              key="request"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-amber/40 bg-ink-3 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-widest text-amber">
                  <BellRing aria-hidden className="h-3.5 w-3.5" />
                  {d.newOrder}
                </span>
                <span className="font-mono text-[11px] text-muted">₹{CART_TOTAL}</span>
              </div>
              <ul className="mt-2 space-y-1">
                {CART.map((item) => (
                  <li
                    key={item.name}
                    className="flex justify-between text-xs text-cream"
                  >
                    <span>
                      <span className="font-mono text-amber">{item.qty}×</span>{" "}
                      {item.name}
                    </span>
                    <span className="font-mono text-muted">₹{item.price}</span>
                  </li>
                ))}
              </ul>
              <div
                className={`mt-3 flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors ${
                  state === "done"
                    ? "bg-green/20 text-green"
                    : "bg-amber text-ink"
                }`}
              >
                {state === "done" ? (
                  <>
                    <ChefHat aria-hidden className="h-3.5 w-3.5" />
                    {d.kotSent}
                  </>
                ) : (
                  d.accept
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Table QR → phone order → counter request → KOT. The whole pitch, animated. */
export function QrDemo() {
  const reduced = useReducedMotionSafe();
  const { lang } = useLang();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setTick((t) => (t + 1) % CYCLE), TICK_MS);
    return () => clearInterval(id);
  }, [reduced]);

  const t = reduced ? ACCEPT_AT : tick;
  const sending = !reduced && tick === SEND_AT;

  return (
    <div
      aria-hidden
      className="relative flex flex-col items-center gap-6 md:flex-row md:items-stretch md:justify-center md:gap-0"
    >
      <div className="counter-glow absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,173,51,0.16),transparent)]" />

      {/* phone */}
      <div className="w-56 shrink-0 rounded-[2rem] border-2 border-line bg-ink-2 p-2.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
        <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-ink-3" />
        <div className="h-64 rounded-2xl bg-ink p-3">
          <PhoneScreen tick={t} lang={lang} />
        </div>
      </div>

      {/* signal path */}
      <div className="relative hidden w-20 self-center md:block">
        <div className="border-t border-dashed border-line" />
        {sending && (
          <motion.span
            initial={{ left: 0, opacity: 0 }}
            animate={{ left: "100%", opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.8, ease: "easeIn" }}
            className="absolute -top-[3px] h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_8px_2px_rgba(255,173,51,0.6)]"
          />
        )}
      </div>

      <div className="self-center">
        <CounterPanel tick={t} lang={lang} />
      </div>
    </div>
  );
}
