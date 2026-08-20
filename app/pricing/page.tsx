import type { Metadata } from "next";
import { Content } from "./content";

export const metadata: Metadata = {
  title: "Pricing — one-time setup, zero monthly rent",
  description:
    "One-time setup fee, zero monthly rent. Get an exact written quote in the demo call — no haggling, no hidden charges.",
};

export default function PricingPage() {
  return <Content />;
}
