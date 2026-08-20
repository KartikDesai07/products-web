import { Faq } from "@/components/faq";
import { Features } from "@/components/features";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { LeadForm } from "@/components/lead-form";
import { Nav } from "@/components/nav";
import { Offline } from "@/components/offline";
import { Pricing } from "@/components/pricing";
import { QrSection } from "@/components/qr-section";
import { RushDemo } from "@/components/rush-demo";
import { Steps } from "@/components/steps";
import { Ticker } from "@/components/ticker";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Ticker />
        <Features />
        <QrSection />
        <RushDemo />
        <Offline />
        <Pricing />
        <Steps />
        <Faq />
        <LeadForm />
      </main>
      <Footer />
    </>
  );
}
