"use client";

import { useEffect } from "react";
import { FeatureBar, Hero } from "@/components/landing/Hero";
import { ClosingCta, FreshProjects, HowItWorks, IllustratorsToDiscover } from "@/components/landing/Sections";
import { usePageTitle } from "@/lib/utils";

export default function Home() {
  usePageTitle("");

  // The page renders after mount (demo data lives in the browser), so a direct visit to
  // /#how-it-works needs a nudge to land on the section.
  useEffect(() => {
    if (!window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, []);

  return (
    <div className="pb-24">
      <Hero />
      <FeatureBar />
      <FreshProjects />
      <IllustratorsToDiscover />
      <HowItWorks />
      <ClosingCta />
    </div>
  );
}
