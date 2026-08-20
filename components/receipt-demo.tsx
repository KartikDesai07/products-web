"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

const ORDER = [
  { qty: 2, name: "Adrak Chai", price: 40 },
  { qty: 1, name: "Bun Maska", price: 35 },
  { qty: 2, name: "Cutting Coffee", price: 30 },
  { qty: 1, name: "Veg Sandwich", price: 95 },
] as const;

const SUBTOTAL = 200;
const GST = 10;
const TOTAL = 210;

const TICK_MS = 620;
const TAP_START = 1; // ticks before first item is "tapped"
const PRINT_START = TAP_START + ORDER.length + 1;
const RECEIPT_LINE_COUNT = 10;
const CYCLE = PRINT_START + RECEIPT_LINE_COUNT + 8; // + hold before loop

function Line({
  left,
  right,
  strong,
}: {
  left: string;
  right?: string;
  strong?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex justify-between gap-4 ${
        strong ? "text-[15px] font-bold" : "text-[13px]"
      }`}
    >
      <span>{left}</span>
      {right !== undefined && <span>{right}</span>}
    </motion.div>
  );
}

/** The signature: a POS panel billing an order, receipt printing out beneath it. */
export function ReceiptDemo() {
  const reduced = useReducedMotionSafe();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setTick((t) => (t + 1) % CYCLE), TICK_MS);
    return () => clearInterval(id);
  }, [reduced]);

  const tapped = reduced
    ? ORDER.length
    : Math.min(Math.max(tick - TAP_START, 0), ORDER.length);
  const printedLines = reduced
    ? RECEIPT_LINE_COUNT
    : Math.min(Math.max(tick - PRINT_START, 0), RECEIPT_LINE_COUNT);
  const runningTotal = ORDER.slice(0, tapped).reduce(
    (sum, item) => sum + item.price,
    0
  );

  const receipt = [
    <Line key="h1" left="APNA DEMO CAFE" right="BILL #042" strong />,
    <div key="r1" className="receipt-rule my-1.5" />,
    ...ORDER.map((item) => (
      <Line
        key={item.name}
        left={`${item.qty}x ${item.name}`}
        right={`₹${item.price}`}
      />
    )),
    <div key="r2" className="receipt-rule my-1.5" />,
    <Line key="s" left="Subtotal" right={`₹${SUBTOTAL}`} />,
    <Line key="g" left="GST 5%" right={`₹${GST}`} />,
    <Line key="t" left="TOTAL" right={`₹${TOTAL}`} strong />,
  ];
  // header + rule + 4 items + rule + subtotal + gst + total = 10 printable slots
  const slots = receipt.slice(0, printedLines);

  return (
    <div className="relative mx-auto w-full max-w-sm select-none" aria-hidden>
      {/* counter-light glow */}
      <div className="counter-glow absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,173,51,0.22),transparent)]" />

      {/* POS order panel */}
      <div className="rounded-2xl border border-line bg-ink-2 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
            TABLE 4 · DINE-IN
          </p>
          <p className="flex items-center gap-1.5 font-mono text-[11px] text-green">
            <span className="blink inline-block h-1.5 w-1.5 rounded-full bg-green" />
            LIVE
          </p>
        </div>

        <div className="mt-3 grid min-h-[152px] content-start gap-1.5">
          {ORDER.slice(0, tapped).map((item) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: reduced ? 0 : -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.32 }}
              className="flex items-center justify-between rounded-lg bg-ink-3 px-3 py-2 text-sm"
            >
              <span className="text-cream">
                <span className="font-mono text-amber">{item.qty}×</span>{" "}
                {item.name}
              </span>
              <span className="font-mono text-muted">₹{item.price}</span>
            </motion.div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm text-muted">Total</span>
          <span className="font-display text-2xl font-bold text-amber">
            ₹{tapped === ORDER.length ? TOTAL : runningTotal}
          </span>
        </div>
      </div>

      {/* printer slot */}
      <div className="mx-auto h-2 w-3/4 rounded-b-xl bg-ink-3" />

      {/* the receipt printing out */}
      <div className="mx-auto w-[86%] overflow-hidden">
        {printedLines > 0 && (
          <div className="paper tear-b px-5 pb-6 pt-4 font-mono leading-6">
            {slots}
            {printedLines === RECEIPT_LINE_COUNT && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-2 text-center text-[11px] tracking-[0.18em] text-paper-mut"
              >
                CASH · 19:42 · DHANYAVAAD, PHIR AANA!
              </motion.p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
