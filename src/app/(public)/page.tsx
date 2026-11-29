import type { Metadata } from "next";

import { BenefitsSection } from "@/components/sections/benefits";
import { CohortIntroSection } from "@/components/sections/cohort-intro";
import { FinalCtaSection } from "@/components/sections/final-cta";
import { FoundingHero } from "@/components/sections/hero";
import { JourneySection } from "@/components/sections/journey";
import { MissionSection } from "@/components/sections/mission";
import { PrinciplesSection } from "@/components/sections/principles";
import { TextLoopLazy } from "@/components/TextLoopLazy";
import { SITE_URL } from "@/lib/constants";

const description =
  "Join Code Yaar's Global Founding Cohort 2026–27. Connect with aspiring developers worldwide, take part in practical learning activities, and help shape a growing programming community.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Code Yaar | Be Part of What Comes Next — Founding Cohort",
    template: "%s — Code Yaar",
  },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Code Yaar | Be Part of What Comes Next — Founding Cohort",
    description,
    url: "/",
  },
};

export default function HomePage() {
  return (
    <>
      <FoundingHero />
      <div className="py-6 md:py-8">
        <TextLoopLazy
          text="THINK • BUILD • EVOLVE"
          shape="wave"
          speed={65}
          direction="forward"
          separator="✦"
          curviness={42}
          tilt={0}
          fontSize={42}
          fontWeight={750}
          letterSpacing={2}
          uppercase
          ribbon={false}
          edgeFade={0.7}
          cross={false}
          draggable={false}
          scrollBoost={0}
          outline={false}
          pauseOnHover
        />
      </div>
      <MissionSection />
      <PrinciplesSection />
      <BenefitsSection />
      <div className="py-8 md:py-12 overflow-hidden">
        <TextLoopLazy
          text="CODE YAAR • GLOBAL BUILDERS • THINK BUILD EVOLVE"
          shape="wave"
          speed={90}
          direction="forward"
          separator="✦"
          curviness={90}
          tilt={0}
          fontSize={46}
          fontWeight={800}
          letterSpacing={2}
          uppercase
          ribbon
          ribbonColor="#07875F"
          ribbonWidth={86}
          edgeFade={0}
          cross={false}
          draggable={false}
          scrollBoost={0}
          outline={false}
          pauseOnHover
        />
      </div>
      <CohortIntroSection />
      <JourneySection />
      <FinalCtaSection />
    </>
  );
}
