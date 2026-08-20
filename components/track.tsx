"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VID_KEY = "tez-vid";

function visitorId(): string {
  try {
    let vid = window.localStorage.getItem(VID_KEY);
    if (!vid) {
      vid = crypto.randomUUID();
      window.localStorage.setItem(VID_KEY, vid);
    }
    return vid;
  } catch {
    // storage blocked — a per-pageview id still lets the visit count
    return crypto.randomUUID();
  }
}

/** Fire-and-forget page-view beacon for the admin dashboard. */
export function Track() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    let lang = "en";
    try {
      lang = window.localStorage.getItem("site-lang") === "hi" ? "hi" : "en";
    } catch {
      // storage blocked — report the default language
    }
    const payload = {
      path: pathname,
      vid: visitorId(),
      lang,
      ref: document.referrer,
    };
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // analytics must never break the page
    });
  }, [pathname]);

  return null;
}
