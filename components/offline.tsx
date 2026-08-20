"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";
import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { Eyebrow, Reveal } from "@/components/reveal";

const PHASE_MS = 2600;
// online → offline (orders queue up) → syncing → back to online
const PHASES = ["online", "offline", "sync"] as const;
type Phase = (typeof PHASES)[number];

const COPY = {
  en: {
    eyebrow: "Monsoon-proof billing",
    title1: "Lost signal?",
    titleAccent: "Billing keeps running.",
    body: "This isn't just a website — it's an offline-first app. If the internet drops, orders save to a local queue and sync themselves the moment it's back. The router's mood at rush hour doesn't get to stop your business.",
    pwaLine: "PWA — INSTALL ON PHONE / TABLET / PC, NO PLAY STORE NEEDED",
    queuedSuffix: "ORDERS QUEUED — DATA SAFE",
    syncing: "SYNCING QUEUE…",
    synced: "ALL SYNCED — SAFE IN THE CLOUD",
    chipQueued: "QUEUED",
    chipSaved: "SAVED ✓",
  },
  hi: {
    eyebrow: "Monsoon-proof billing",
    title1: "Net gaya?",
    titleAccent: "Billing chalti rahegi.",
    body: "Ye sirf website nahi — offline-first app hai. Internet jaye to orders local queue me save hote hain, aur net wapas aate hi khud sync ho jate hain. Rush hour me router ka mood aapka dhandha nahi rokta.",
    pwaLine: "PWA — PHONE / TABLET / PC PE INSTALL, BINA PLAY STORE KE",
    queuedSuffix: "ORDERS QUEUED — DATA SAFE",
    syncing: "QUEUE SYNC HO RAHA HAI…",
    synced: "SAB SYNCED — CLOUD PE SAFE",
    chipQueued: "QUEUED",
    chipSaved: "SAVED ✓",
  },
} as const;

export function Offline() {
  const reduced = useReducedMotionSafe();
  const { lang } = useLang();
  const t = COPY[lang];
  const [phase, setPhase] = useState<Phase>("online");
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      setPhase((p) => {
        const next = PHASES[(PHASES.indexOf(p) + 1) % PHASES.length];
        setQueued(next === "offline" ? 3 : 0);
        return next;
      });
    }, PHASE_MS);
    return () => clearInterval(id);
  }, [reduced]);

  const badge = {
    online: { label: "ONLINE", cls: "bg-green/15 text-green", Icon: Wifi },
    offline: { label: "OFFLINE", cls: "bg-amber/15 text-amber", Icon: CloudOff },
    sync: { label: "SYNCING…", cls: "bg-chai/20 text-chai", Icon: RefreshCw },
  }[phase];

  return (
    <section className="border-y border-line bg-ink-2/40">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
        <Reveal>
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
            {t.title1}
            <br />
            <span className="text-amber">{t.titleAccent}</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted">{t.body}</p>
          <p className="mt-4 font-mono text-xs tracking-[0.18em] text-muted">
            {t.pwaLine}
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <div
            aria-hidden
            className="mx-auto w-full max-w-sm rounded-2xl border border-line bg-ink-2 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]"
          >
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
                COUNTER 1
              </p>
              <motion.span
                key={phase}
                initial={{ opacity: 0, scale: reduced ? 1 : 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] tracking-widest ${badge.cls}`}
              >
                <badge.Icon className="h-3.5 w-3.5" strokeWidth={2} />
                {badge.label}
              </motion.span>
            </div>

            <div className="mt-4 space-y-2">
              {["Bill #118 — ₹340", "Bill #119 — ₹185", "Bill #120 — ₹520"].map(
                (bill, i) => (
                  <div
                    key={bill}
                    className="flex items-center justify-between rounded-lg bg-ink-3 px-3 py-2.5 font-mono text-xs text-cream"
                  >
                    <span>{bill}</span>
                    <motion.span
                      key={`${phase}-${i}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.12 }}
                      className={
                        phase === "offline" ? "text-amber" : "text-green"
                      }
                    >
                      {phase === "offline" ? t.chipQueued : t.chipSaved}
                    </motion.span>
                  </div>
                )
              )}
            </div>

            <p className="mt-4 text-center font-mono text-[11px] tracking-[0.18em] text-muted">
              {phase === "offline"
                ? `${queued} ${t.queuedSuffix}`
                : phase === "sync"
                  ? t.syncing
                  : t.synced}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
