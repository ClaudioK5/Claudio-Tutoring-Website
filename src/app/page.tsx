import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { TrustStats } from "@/components/TrustStats";
import { ValueProposition } from "@/components/ValueProposition";
import { Subjects } from "@/components/Subjects";
import { EserciziariPreview } from "@/components/EserciziariPreview";
import { ExperienceValue } from "@/components/ExperienceValue";
import { SelectedTutors } from "@/components/SelectedTutors";
import { HowItWorks } from "@/components/HowItWorks";
import { Results } from "@/components/Results";
import { Testimonials } from "@/components/Testimonials";
import { About } from "@/components/About";
import { IntroVideo } from "@/components/IntroVideo";
import { MetodoClaudio } from "@/components/MetodoClaudio";
import { WhyClaudio } from "@/components/WhyClaudio";
import { Pricing } from "@/components/Pricing";
import { RipassoTeaser } from "@/components/RipassoTeaser";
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
        <RipassoTeaser />
        <EserciziariPreview />
        <ExperienceValue />
        <SelectedTutors />
        <HowItWorks />
        <Results />
        <Testimonials />
        <About />
        <IntroVideo />
        <MetodoClaudio />
        <WhyClaudio />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
