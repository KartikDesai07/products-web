import type { Metadata } from "next";
import { Content } from "./content";

export const metadata: Metadata = {
  title: "Book a free demo — we call within 24 hours",
  description:
    "Fill the demo slip, get a call within 24 hours — a live demo with your own menu.",
};

export default function DemoPage() {
  return <Content />;
}
