"use client";

import { useCallback, useSyncExternalStore } from "react";

export type Lang = "en" | "hi";

const STORAGE_KEY = "site-lang";
const CHANGE_EVENT = "site-lang-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
  } catch {
    // storage blocked (private mode / site-data off) — stay on the default
    return "en";
  }
}

/**
 * Global language store — no provider needed. SSR and hydration always
 * render "en" (the default); a saved "hi" preference applies right after
 * mount, so server and client markup never diverge.
 */
export function useLang(): { lang: Lang; setLang: (l: Lang) => void } {
  const lang = useSyncExternalStore(subscribe, getSnapshot, () => "en" as Lang);
  const setLang = useCallback((l: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // storage blocked — the toggle just won't persist across reloads
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return { lang, setLang };
}

/** Pick the current language's copy from a {en, hi} pair. */
export function pick<T>(lang: Lang, copy: { en: T; hi: T }): T {
  return copy[lang];
}
