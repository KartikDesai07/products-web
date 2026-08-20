"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";
import { Eyebrow, Reveal } from "@/components/reveal";
import { SITE } from "@/lib/site";
import {
  Turnstile,
  isTurnstileConfigured,
  resetTurnstile,
} from "@/components/turnstile";
import {
  validateLead,
  type FieldError,
  type LeadErrors,
  type LeadInput,
} from "@/lib/leads";

/** Resolve a per-field error to a message; copy may be a string or reason-map. */
function resolveError(
  copy: string | Record<string, string>,
  reason: FieldError | undefined
): string {
  if (typeof copy === "string") return copy;
  const key = reason === true || reason === undefined ? "format" : reason;
  return copy[key] ?? copy.format ?? "";
}

const EMPTY: LeadInput = { name: "", mobile: "", email: "", city: "", pincode: "" };

const COPY = {
  en: {
    eyebrow: "Free demo — call within 24 hours",
    title1: "Let's get your ",
    titleAccent: "order",
    title2: " going",
    sub: "One demo order — totally free. Fill the slip, and we'll call within 24 hours to show you the full system with your menu loaded in.",
    fields: {
      name: { label: "Name", placeholder: "Your name" },
      mobile: { label: "Mobile", placeholder: "10-digit number" },
      email: { label: "Email", placeholder: "you@example.com" },
      city: { label: "City", placeholder: "Your city" },
      pincode: { label: "Pincode", placeholder: "6-digit" },
    },
    errors: {
      name: "Please enter your name",
      mobile: {
        format: "Enter a 10-digit mobile number (starting 6-9)",
        fake: "That doesn't look like a real mobile number",
      },
      email: {
        format: "Please enter a valid email address",
        fake: "Please use a real email address",
        disposable: "Temporary email addresses aren't accepted",
      },
      city: "Please enter your city",
      pincode: "Please enter a 6-digit pincode",
    },
    submitting: "Printing…",
    submit: "Book a free demo",
    saveFailed: "Could not save — please try again",
    genericServerError: "Something went wrong — please try again",
    captchaNeeded: "Please complete the verification below",
    rateLimited: "Too many attempts — please wait a minute",
    orderReceived: "ORDER RECEIVED",
    demoLine: "1× Free demo —",
    callLine: (mobile: string) => `We'll call ${mobile} within 24 hours.`,
    thanks: "THANK YOU! SEE YOU SOON.",
    noSpam: "NO SPAM · ONLY FOR THE DEMO CALL",
  },
  hi: {
    eyebrow: "Free demo — 24 ghante me call",
    title1: "Chalo, ",
    titleAccent: "order",
    title2: " lagaate hain",
    sub: "Ek demo ka order — bilkul free. Slip bhariye, hum 24 ghante me call karke aapke menu ke saath poora system dikhate hain.",
    fields: {
      name: { label: "Naam", placeholder: "Aapka naam" },
      mobile: { label: "Mobile", placeholder: "10-digit number" },
      email: { label: "Email", placeholder: "aap@example.com" },
      city: { label: "City", placeholder: "Sheher" },
      pincode: { label: "Pincode", placeholder: "6-digit" },
    },
    errors: {
      name: "Apna naam likhiye",
      mobile: {
        format: "10-digit mobile number likhiye (6-9 se shuru)",
        fake: "Ye sahi mobile number nahi lag raha",
      },
      email: {
        format: "Sahi email address likhiye",
        fake: "Asli email address daaliye",
        disposable: "Temporary email accept nahi hote",
      },
      city: "Apna city likhiye",
      pincode: "6-digit pincode likhiye",
    },
    submitting: "Print ho raha hai…",
    submit: "Demo book karo — free",
    saveFailed: "Save nahi hua",
    genericServerError: "Kuch gadbad hui — phir try kariye",
    captchaNeeded: "Neeche verification poora kariye",
    rateLimited: "Bahut baar try kiya — ek minute ruk jaao",
    orderReceived: "ORDER RECEIVED",
    demoLine: "1× Free demo —",
    callLine: (mobile: string) => `24 ghante ke andar ${mobile} pe call aayega.`,
    thanks: "DHANYAVAAD! JALDI MILTE HAIN.",
    noSpam: "NO SPAM · SIRF DEMO CALL KE LIYE",
  },
} as const;

const FIELD_KEYS: Array<{
  key: keyof LeadInput;
  type: string;
  inputMode?: "numeric" | "email" | "tel";
  span2?: boolean;
}> = [
  { key: "name", type: "text", span2: true },
  { key: "mobile", type: "tel", inputMode: "tel" },
  { key: "email", type: "email", inputMode: "email" },
  { key: "city", type: "text" },
  { key: "pincode", type: "text", inputMode: "numeric" },
];

type Status = "idle" | "sending" | "done";

/** "98 765-43210" → "98XXXXXX10" — mask from digits only, whatever the user typed. */
function maskMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return `${digits.slice(0, 2)}XXXXXX${digits.slice(8)}`;
}

/** titleAs="h1" on pages where this form is the main content (e.g. /demo). */
export function LeadForm({ titleAs: Title = "h2" }: { titleAs?: "h1" | "h2" }) {
  const reduced = useReducedMotionSafe();
  const { lang } = useLang();
  const t = COPY[lang];
  const [values, setValues] = useState<LeadInput>(EMPTY);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");
  // Honeypot: real users never see or fill this; bots that parse the form do.
  const [company, setCompany] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const doneRef = useRef<HTMLDivElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { errors: fieldErrors, lead } = validateLead(values);
    setErrors(fieldErrors);
    setServerError("");
    if (!lead) return;
    if (isTurnstileConfigured() && !captchaToken) {
      setServerError(t.captchaNeeded);
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...lead,
          company,
          turnstileToken: captchaToken,
          sourcePath:
            typeof window !== "undefined" ? window.location.pathname : "",
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        fields?: LeadErrors;
      };
      if (json.success) {
        setStatus("done");
        return;
      }
      // Server rejected — a used Turnstile token can't be replayed, so force
      // a fresh challenge before the visitor retries.
      setStatus("idle");
      if (isTurnstileConfigured()) {
        resetTurnstile();
        setCaptchaToken("");
      }
      if (json.error === "validation-failed" && json.fields) {
        // Surface server-side field errors (e.g. an undeliverable email
        // domain) on the exact field, not as a generic failure.
        setErrors(json.fields);
      } else if (json.error === "captcha-failed") {
        setServerError(t.captchaNeeded);
      } else if (json.error === "rate-limited") {
        setServerError(t.rateLimited);
      } else {
        setServerError(t.saveFailed);
      }
    } catch {
      setStatus("idle");
      if (isTurnstileConfigured()) {
        resetTurnstile();
        setCaptchaToken("");
      }
      setServerError(t.genericServerError);
    }
  }

  return (
    <section id="demo" className="relative overflow-hidden py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,173,51,0.1),transparent)]"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-xl text-center">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <Title className="mt-4 font-display text-4xl font-extrabold tracking-tight text-cream sm:text-5xl">
            {t.title1}
            <span className="text-amber">{t.titleAccent}</span>
            {t.title2}
          </Title>
          <p className="mt-4 text-muted">{t.sub}</p>
        </Reveal>

        <Reveal delay={0.15} className="mx-auto mt-12 max-w-md">
          <div className="paper tear-t tear-b px-7 pb-10 pt-9 font-mono shadow-[0_32px_80px_-32px_rgba(0,0,0,0.9)]">
            <AnimatePresence mode="wait" initial={false}>
              {status === "done" ? (
                <motion.div
                  key="done"
                  ref={doneRef}
                  tabIndex={-1}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  // Focus once the slip has actually mounted and faded in —
                  // an effect on `status` fires too early under
                  // AnimatePresence mode="wait" (exit still playing).
                  onAnimationComplete={() => doneRef.current?.focus()}
                  className="text-center focus:outline-none"
                >
                  {[
                    <p key="1" className="text-lg font-bold tracking-widest text-paper-ink">
                      {t.orderReceived} ✓
                    </p>,
                    <div key="2" className="receipt-rule my-4" />,
                    <p key="3" className="text-sm text-paper-ink">
                      {t.demoLine} {values.name.trim()}
                    </p>,
                    <p key="4" className="mt-2 text-sm text-paper-ink/75">
                      {t.callLine(maskMobile(values.mobile))}
                    </p>,
                    <div key="5" className="receipt-rule my-4" />,
                    <p key="6" className="text-[11px] tracking-[0.18em] text-paper-mut">
                      {t.thanks}
                    </p>,
                  ].map((node, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: reduced ? 0 : -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: reduced ? 0 : 0.15 + i * 0.18 }}
                    >
                      {node}
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  exit={{ opacity: 0 }}
                  onSubmit={submit}
                  noValidate
                >
                  <div className="flex items-baseline justify-between text-[11px] tracking-[0.2em] text-paper-mut">
                    <span>{SITE.brand.toUpperCase()} · DEMO SLIP</span>
                    <span>#FREE</span>
                  </div>
                  <div className="receipt-rule mt-3 mb-5" />

                  {/* Honeypot — off-screen; a filled value means a bot. */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute left-[-9999px] h-0 w-0 overflow-hidden"
                  >
                    <label>
                      Company (leave this empty)
                      <input
                        type="text"
                        name="company"
                        tabIndex={-1}
                        autoComplete="off"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                    {FIELD_KEYS.map((f) => (
                      <label
                        key={f.key}
                        className={f.span2 ? "sm:col-span-2" : ""}
                      >
                        <span className="block text-[10px] uppercase tracking-[0.22em] text-paper-mut">
                          {t.fields[f.key].label}
                        </span>
                        <input
                          type={f.type}
                          inputMode={f.inputMode}
                          value={values[f.key]}
                          onChange={(e) =>
                            setValues((v) => ({ ...v, [f.key]: e.target.value }))
                          }
                          placeholder={t.fields[f.key].placeholder}
                          aria-invalid={errors[f.key] ? true : undefined}
                          aria-describedby={
                            errors[f.key] ? `${f.key}-error` : undefined
                          }
                          className="mt-1 w-full border-b-2 border-dashed border-paper-ink/25 bg-transparent pb-1.5 text-[15px] text-paper-ink placeholder:text-paper-mut/80 focus:border-amber-deep focus:outline-none"
                        />
                        {errors[f.key] && (
                          <span
                            id={`${f.key}-error`}
                            role="alert"
                            className="mt-1 block text-[11px] text-danger"
                          >
                            {resolveError(t.errors[f.key], errors[f.key])}
                          </span>
                        )}
                      </label>
                    ))}
                  </div>

                  <Turnstile onToken={setCaptchaToken} />

                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="mt-7 w-full rounded-full bg-amber-deep py-3.5 font-sans text-base font-semibold text-paper transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                  >
                    {status === "sending" ? t.submitting : t.submit}
                  </button>

                  {serverError && (
                    <p role="alert" className="mt-3 text-center text-[12px] text-danger">
                      {serverError}
                    </p>
                  )}

                  <p className="mt-4 text-center text-[10px] tracking-[0.14em] text-paper-mut">
                    {t.noSpam}
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
