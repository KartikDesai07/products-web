import type { Metadata } from "next";
import { Content } from "./content";

export const metadata: Metadata = {
  title: "Features — the whole POS, one place",
  description:
    "From billing to reports — counter, kitchen, tables, customers and the owner dashboard. The complete POS feature list in one place.",
};

export default function FeaturesPage() {
  return <Content />;
}
