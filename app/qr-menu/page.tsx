import type { Metadata } from "next";
import { Content } from "./content";

export const metadata: Metadata = {
  title: "Table QR ordering — orders straight to the counter",
  description:
    "Every table gets its own QR. Customers scan, browse the menu on their phone and order — the request lands on your POS. You accept it, and the KOT prints in the kitchen.",
};

export default function QrMenuPage() {
  return <Content />;
}
