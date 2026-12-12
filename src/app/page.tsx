import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { TrustStats } from "@/components/TrustStats";
import { ValueProposition } from "@/components/ValueProposition";
import { Subjects } from "@/components/Subjects";
import { ExperienceValue } from "@/components/ExperienceValue";
import { SelectedTutors } from "@/components/SelectedTutors";
import { HowItWorks } from "@/components/HowItWorks";
import { RipassoTeaser } from "@/components/RipassoTeaser";
import { SchemiTeaser } from "@/components/SchemiTeaser";
import { EserciziariPreview } from "@/components/EserciziariPreview";
import { Results } from "@/components/Results";
import { Testimonials } from "@/components/Testimonials";
import { About } from "@/components/About";
import { IntroVideo } from "@/components/IntroVideo";
import { LessonPerks } from "@/components/LessonPerks";
import { Pricing } from "@/components/Pricing";
import { FAQ } from "@/components/FAQ";
import { FinalCTA } from "@/components/FinalCTA";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <TrustStats />
        <ValueProposition />
        <Subjects />
        <ExperienceValue />
        <SelectedTutors />
        <HowItWorks />
        <RipassoTeaser />
        <SchemiTeaser />
        <EserciziariPreview />
        <Results />
        <Testimonials />
        <About />
        <IntroVideo />
        <LessonPerks />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
