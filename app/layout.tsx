import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Kalam,
  Spline_Sans_Mono,
} from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { Track } from "@/components/track";
import { SITE } from "@/lib/site";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const receipt = Spline_Sans_Mono({
  variable: "--font-receipt",
  subsets: ["latin"],
});

// Handwritten annotations (supports Devanagari for the Hindi voice).
const hand = Kalam({
  variable: "--font-handwriting",
  subsets: ["latin", "devanagari"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.brand} — ${SITE.tagline}`,
    template: `%s · ${SITE.brand}`,
  },
  description: SITE.description,
  openGraph: {
    siteName: SITE.brand,
    type: "website",
    locale: "en_IN",
    title: `${SITE.brand} — ${SITE.tagline}`,
    description: SITE.description,
  },
  twitter: {
    card: "summary",
    title: `${SITE.brand} — ${SITE.tagline}`,
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#1a120b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${receipt.variable} ${hand.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
        <Track />
      </body>
    </html>
  );
}
