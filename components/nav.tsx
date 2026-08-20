"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BadgePercent, Menu, X } from "lucide-react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useLang } from "@/lib/i18n";
import { DEMO_PATH, NAV_LINKS, PROMO, SITE } from "@/lib/site";

const SCROLLED_AT_PX = 24;
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const COPY = {
  en: {
    demo: "Free demo",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    dismissPromo: "Dismiss offer",
    menuLabel: "Menu",
  },
  hi: {
    demo: "Free demo",
    openMenu: "Menu kholo",
    closeMenu: "Menu band karo",
    dismissPromo: "Offer hatao",
    menuLabel: "Menu",
  },
} as const;

function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div
      className={`flex items-center rounded-full border border-line p-0.5 font-mono text-[11px] ${className}`}
    >
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2.5 py-1 transition-colors ${
            lang === l ? "bg-amber font-bold text-ink" : "text-muted hover:text-cream"
          }`}
        >
          {l === "en" ? "EN" : "हिं"}
        </button>
      ))}
    </div>
  );
}

// Dismissal survives client-side navigation (Nav remounts per page) but
// resets next session — it is a promo, after all. Hydration-safe: the server
// snapshot is always "not dismissed".
const PROMO_KEY = "promo-dismissed";
const PROMO_EVENT = "promo-dismissed-change";

function subscribePromo(onChange: () => void) {
  window.addEventListener(PROMO_EVENT, onChange);
  return () => window.removeEventListener(PROMO_EVENT, onChange);
}

function readPromoDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(PROMO_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissPromo() {
  try {
    window.sessionStorage.setItem(PROMO_KEY, "1");
  } catch {
    // storage blocked — the bar just stays for this page
  }
  window.dispatchEvent(new Event(PROMO_EVENT));
}

function PromoBar() {
  const { lang } = useLang();
  const dismissed = useSyncExternalStore(
    subscribePromo,
    readPromoDismissed,
    () => false
  );
  const t = COPY[lang];
  if (!PROMO.enabled) return null;

  return (
    <AnimatePresence initial={false}>
      {!dismissed && (
        <motion.div
          initial={false}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="overflow-hidden bg-amber"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 sm:px-6">
            <p className="flex items-center justify-center gap-1.5 text-center font-mono text-[11px] font-bold tracking-wide text-ink sm:text-xs">
              <BadgePercent
                aria-hidden
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={2.25}
              />
              {lang === "en" ? PROMO.en : PROMO.hi}
            </p>
            <button
              type="button"
              onClick={dismissPromo}
              aria-label={t.dismissPromo}
              className="shrink-0 rounded-full p-1 text-ink/70 transition-colors hover:text-ink"
            >
              <X aria-hidden className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotionSafe();
  const { lang } = useLang();
  const pathname = usePathname();
  const t = COPY[lang];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_AT_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the mobile menu is open: lock page scroll, close on Escape
  // (returning focus to the toggle), and close if the viewport grows past
  // md — the menu and its toggle are md:hidden, so the lock would otherwise
  // be unreachable.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const mql = window.matchMedia("(min-width: 768px)");
    const onBreakpoint = () => {
      if (mql.matches) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    mql.addEventListener("change", onBreakpoint);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      mql.removeEventListener("change", onBreakpoint);
    };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`enter-drop fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open
          ? "bg-ink/90 backdrop-blur-md border-b border-line"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <PromoBar />
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-baseline gap-1.5"
        >
          <span className="font-display text-xl font-extrabold tracking-tight text-cream">
            {SITE.brand}
          </span>
          <span aria-hidden className="h-2 w-2 rounded-full bg-amber" />
        </Link>

        <ul className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`text-sm transition-colors hover:text-cream ${
                  isActive(l.href) ? "text-amber" : "text-muted"
                }`}
              >
                {l[lang]}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <LangToggle className="hidden sm:flex" />
          <Link
            href={DEMO_PATH}
            className="rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink transition-transform hover:scale-[1.04] active:scale-[0.98]"
          >
            {t.demo}
          </Link>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? t.closeMenu : t.openMenu}
            className="rounded-lg p-2 text-cream md:hidden"
          >
            {open ? (
              <X aria-hidden className="h-5 w-5" />
            ) : (
              <Menu aria-hidden className="h-5 w-5" />
            )}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.menuLabel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-x-0 top-full z-40 h-[calc(100dvh-4rem)] overflow-y-auto bg-ink/95 backdrop-blur-md md:hidden"
          >
            <ul className="flex flex-col gap-2 px-6 pt-8">
              {[
                ...NAV_LINKS,
                { href: DEMO_PATH, en: COPY.en.demo, hi: COPY.hi.demo },
              ].map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, x: reduced ? 0 : -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: reduced ? 0 : 0.05 + i * 0.06,
                    ease: EASE_OUT,
                  }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`block border-b border-line py-4 font-display text-2xl font-bold ${
                      isActive(l.href) ? "text-amber" : "text-cream"
                    }`}
                  >
                    {l[lang]}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="flex items-center justify-between px-6 pt-6">
              <p className="font-mono text-[11px] tracking-[0.22em] text-muted">
                WHATSAPP: {SITE.phoneDisplay}
              </p>
              <LangToggle />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
