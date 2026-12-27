import { HeroHeader as DuskHeroSection1Header } from "@/components/sections/tailark-oss-dusk-hero-section-1-header/tailark-oss-dusk-hero-section-1-header"
import VeilHeroSection5 from "@/components/sections/tailark-oss-veil-hero-section-5/tailark-oss-veil-hero-section-5"
import VeilFeatures1 from "@/components/sections/tailark-oss-veil-features-1/tailark-oss-veil-features-1"
import MistPricing1 from "@/components/sections/tailark-oss-mist-pricing-1/tailark-oss-mist-pricing-1"
import DuskFaqs1 from "@/components/sections/tailark-oss-dusk-faqs-1/tailark-oss-dusk-faqs-1"
import DuskCallToAction1 from "@/components/sections/tailark-oss-dusk-call-to-action-1/tailark-oss-dusk-call-to-action-1"
import DuskFooter2 from "@/components/sections/tailark-oss-dusk-footer-2/tailark-oss-dusk-footer-2"

export default function Page() {
  return (
    <main>
      <DuskHeroSection1Header />
      <VeilHeroSection5 />
      <VeilFeatures1 />
      <MistPricing1 />
      <DuskFaqs1 />
      <DuskCallToAction1 />
      <DuskFooter2 />
    </main>
  );
}
