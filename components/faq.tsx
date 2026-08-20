"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";
import { Plus } from "lucide-react";
import { Eyebrow, Reveal } from "@/components/reveal";

const COPY = {
  en: {
    eyebrow: "Questions everyone asks",
    heading: "Straight questions, straight answers",
    faqs: [
      {
        q: "Which printer do I need?",
        a: "Any 58mm or 80mm thermal printer works — there's a good chance whatever's already on your counter will do the job. On the demo call, we test it with your printer directly.",
      },
      {
        q: "What happens if the internet goes down?",
        a: "Billing keeps running. Orders queue on the local device and sync themselves the moment the internet's back. This system is built offline-first — for Indian internet.",
      },
      {
        q: "Who owns my data?",
        a: "You do. Cloud accounts are set up in your name and your email — we just handle the configuration. Even if you stop working with us tomorrow, the data stays with you.",
      },
      {
        q: "How long does setup take?",
        a: "2–3 days once your menu is ready. We configure the menu, GST, printer, tables, and staff logins, then stand at the counter with you on day one.",
      },
      {
        q: "What's the price?",
        a: "A one-time setup fee — it depends on your cafe's size and needs. You get an exact, written quote on the demo call. Zero monthly subscription, zero hidden charges.",
      },
      {
        q: "Will my staff be able to run it?",
        a: "The app is as simple as WhatsApp — tap the product, tap print. We train the whole team on go-live day, plus free phone support for 3 months.",
      },
    ],
  },
  hi: {
    eyebrow: "Jo sab poochte hain",
    heading: "Seedhe sawaal, seedhe jawaab",
    faqs: [
      {
        q: "Printer kaunsa chahiye?",
        a: "Koi bhi 58mm ya 80mm thermal printer chalega — jo abhi aapke counter pe hai, bahut chance hai wahi kaam kar jaye. Demo call me hum aapke printer ke saath hi test karte hain.",
      },
      {
        q: "Internet chala jaye to kya hoga?",
        a: "Billing chalti rahegi. Orders local device pe queue ho jate hain aur net aate hi khud sync hote hain. Ye system offline-first bana hai — Indian internet ke liye.",
      },
      {
        q: "Mera data kiska hai?",
        a: "Aapka. Cloud accounts aapke naam aur aapke email pe bante hain — hum bas setup karte hain. Kal ko aap humse baat karna band bhi kar do, data aapke paas rahega.",
      },
      {
        q: "Setup me kitna time lagta hai?",
        a: "Menu ready ho to 2–3 din. Hum menu, GST, printer, tables aur staff logins configure karke, pehle din counter pe saath khade rehte hain.",
      },
      {
        q: "Price kya hai?",
        a: "One-time setup fee — cafe ke size aur zarooraton pe depend karti hai. Demo call me exact quote milta hai, likha hua. Monthly subscription zero, hidden charge zero.",
      },
      {
        q: "Staff ko chalana aa jayega?",
        a: "App WhatsApp jitni simple hai — product pe tap, print pe tap. Go-live wale din puri team ko training dete hain, aur 3 mahine tak phone support free hai.",
      },
    ],
  },
} as const;

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotionSafe();

  return (
    <div className="border-b border-line">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="font-display text-lg font-semibold text-cream">
          {q}
        </span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
          className="shrink-0 text-amber"
        >
          <Plus aria-hidden className="h-5 w-5" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: reduced ? "auto" : 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: reduced ? "auto" : 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-5 pr-8 text-sm leading-relaxed text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Faq() {
  const { lang } = useLang();
  const t = COPY[lang];

  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
      <Reveal>
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
          {t.heading}
        </h2>
      </Reveal>
      <Reveal delay={0.1} className="mt-10">
        <div>
          {t.faqs.map((f, i) => (
            // index key keeps an open answer open across a language toggle
            <FaqItem key={i} q={f.q} a={f.a} />
          ))}
        </div>
      </Reveal>
    </section>
  );
}
