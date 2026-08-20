import type { Metadata } from "next";
import { Content } from "./content";

export const metadata: Metadata = {
  title: "Counter Notes — a blog for people running a cafe",
  description:
    "Straight-up, useful reading on POS, QR ordering, GST billing, and cafe operations — Counter Notes.",
};

export default function BlogIndex() {
  return <Content />;
}
