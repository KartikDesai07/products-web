"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";

// Hold each line long enough to read the joke and enjoy the beat before it flips.
const ROTATE_MS = 7500;

const LINES = {
  en: [
    "Are you our POS? Because you just stole my heart in 3 seconds.",
    "Nice table. It would look better with a QR on it.",
    "You had me at ₹0 monthly rent.",
    "Our bills print faster than your barista says cappuccino.",
  ],
  hi: [
    "Tum bill ho kya? Kyunki tumhare bina table adhoora hai.",
    "Aapke table pe QR nahi? Beta, 2026 chal raha hai.",
    "₹0 monthly rent bola — aur dil le gaya.",
    "Udhaar wali diary retire karo, khata ab app me hai.",
  ],
} as const;

const LABEL = {
  en: "PICK-UP LINE OF THE DAY",
  hi: "AAJ KI PICK-UP LINE",
} as const;

/** Rotating cheeky one-liner — set in handwriting so it reads human, not template. */
export function PickupLine() {
  const { lang } = useLang();
  const reduced = useReducedMotionSafe();
  const [index, setIndex] = useState(0);
  const lines = LINES[lang];

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % LINES.en.length),
      ROTATE_MS
    );
    return () => clearInterval(id);
  }, [reduced]);

  return (
    <div className="min-h-[3.5rem]">
      <p className="font-mono text-[10px] tracking-[0.28em] text-muted">
        {LABEL[lang]}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={`${lang}-${index}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35 }}
          className="mt-1 font-hand text-lg text-chai"
        >
          “{lines[index % lines.length]}”
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
