'use client'

import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HeroSection } from "@/components/landing/hero-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { ProgramShowcase } from "@/components/landing/program-showcase"
import { AiCoachSection } from "@/components/landing/ai-coach-section"
import { ExpertBoard } from "@/components/landing/expert-board"
import { CTASection } from "@/components/landing/cta-section"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <HowItWorks />
        <ProgramShowcase />
        <AiCoachSection />
        <ExpertBoard />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
