/**
 * Single source of truth for the site's brand + contact identity.
 * "TezPOS" is a PLACEHOLDER brand name — change it here and it updates everywhere.
 */
export const SITE = {
  brand: "TezPOS",
  tagline: "Cafe & restaurant billing, made tez.",
  description:
    "Complete POS for Indian cafes & restaurants — 3-second billing, KOT printing, GST-ready receipts, table QR ordering, khata tracking. Works even when the internet doesn't.",
  // Placeholder domain — replace before launch (used by sitemap/robots/metadata).
  url: "https://tezpos.example",
  // Shown in footer / contact strip. Replace with the real number before launch.
  phoneDisplay: "+91 98XXX XXXXX",
  whatsappHref: "https://wa.me/919800000000",
  email: "hello@tezpos.example",
  city: "India",
} as const;

/** Nav/footer destinations with per-language labels. */
export const NAV_LINKS = [
  { href: "/features", en: "Features", hi: "Features" },
  { href: "/qr-menu", en: "QR Menu", hi: "QR Menu" },
  { href: "/pricing", en: "Pricing", hi: "Daam" },
  { href: "/blog", en: "Blog", hi: "Blog" },
] as const;

/** Where every "book a demo" CTA lands. */
export const DEMO_PATH = "/demo";

/** Founding offer — flip `enabled` to retire it everywhere at once. */
export const PROMO = {
  enabled: true,
  en: "First 100 cafes get 10% off setup — be early, like your morning chai.",
  hi: "Pehle 100 cafes ko setup pe 10% off — jaldi karo, chai thandi ho rahi hai!",
  stickerEn: "FIRST 100 · 10% OFF",
  stickerHi: "PEHLE 100 · 10% OFF",
} as const;
