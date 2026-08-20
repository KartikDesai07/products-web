"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/**
 * Hydration-safe replacement for motion's useReducedMotion.
 *
 * motion's hook returns null on the server but the real value on the very
 * first client render, so any render branch keyed on it produces different
 * SSR vs hydration DOM for reduced-motion users (React 19 hydration error).
 * This hook returns false for both the server render and hydration, then
 * updates to the real preference immediately after mount.
 */
export function useReducedMotionSafe(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
