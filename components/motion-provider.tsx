"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * reducedMotion="user" makes motion honour prefers-reduced-motion at
 * animation time (transform/layout animations snap, opacity still fades),
 * so components never need render-time branches that would break hydration.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
