"use client";

import { Hero } from "@/components/Hero";
import { ProblemStatement } from "@/components/ProblemStatement";
import { SolutionSection } from "@/components/SolutionSection";
import { Navbar } from "@/components/layout/Navbar";
import { AuroraBackground } from "@/components/AuroraBackground";

export default function Landing() {
  return (
    <AuroraBackground>
      <Navbar />
      <Hero />
      <ProblemStatement />
      <SolutionSection />

      <footer className="py-12 px-6 border-t border-border/50 bg-card/40">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-sm text-foreground/80 font-medium">
            Civic Bridge — The Civic Bridge • Built for public systems, civic access, and inclusion.
          </p>
        </div>
      </footer>
    </AuroraBackground>
  );
}
