import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/ui/icons";
import { StackedSectionsDemo } from "@/components/ui/stacked-sections-demo";
import { TimelineDemo } from "@/components/ui/timeline-demo";
import { EntrySchemes, EntrySchemesSkeleton } from "@/components/landing/entry-schemes";
import { StudyFolders } from "@/components/landing/study-folders";
import { FeatureShowcase } from "@/components/landing/feature-showcase";
import { SectionHeader } from "@/components/ui/section-header";
import { Hero } from "@/components/landing/hero";
import { HeaderActions } from "@/components/landing/header-actions";
import { SiteMenu } from "@/components/landing/site-menu";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-navy-950 text-steel-100">
      
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 border-b border-steel-700 bg-navy-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-3 py-4 sm:px-4 md:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <SiteMenu />
            <Link href="/" className="flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wide text-white sm:gap-2 sm:text-base sm:tracking-wider">
              <Icons.logo className="size-5 text-gold-400 sm:size-6" />
              <span className="whitespace-nowrap">EARTH SP NDA</span>
            </Link>
          </div>

          <nav className="hidden gap-6 md:flex">
            <Link href="#study-material" className="text-xs font-semibold uppercase tracking-widest text-steel-300 transition-colors hover:text-gold-300">Study Material</Link>
            <Link href="#features" className="text-xs font-semibold uppercase tracking-widest text-steel-300 transition-colors hover:text-gold-300">Features</Link>
            <Link href="#exams" className="text-xs font-semibold uppercase tracking-widest text-steel-300 transition-colors hover:text-gold-300">Exams</Link>
            <Link href="#roadmap" className="text-xs font-semibold uppercase tracking-widest text-steel-300 transition-colors hover:text-gold-300">Roadmap</Link>
            <Link href="/flashcards" className="text-xs font-semibold uppercase tracking-widest text-steel-300 transition-colors hover:text-gold-300">Flashcards</Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <HeaderActions />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Hero />

        {/* Free Study Material: exam folders and the four vaults, always shown */}
        <section id="study-material" className="border-t border-steel-700 px-4 py-16 md:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionHeader as="h2" number="01" label="Free resources" title="Free Study Material" description="Open an exam folder to browse its subjects and chapters, or go straight to a vault." className="mb-12" />
            <StudyFolders />
            <div className="mt-8 text-center">
              <Button asChild variant="outline">
                <Link href="/study-material">Open the full Study Material page</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Feature Cards Section */}
        <section id="features" className="px-4 py-16 md:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionHeader as="h2" number="02" label="Tactical engine" title="Engineered for Aspirants" className="mb-12" />
            <FeatureShowcase />
          </div>
        </section>

        {/* Exam Categories Section */}
        <section id="exams" className="border-t border-steel-700 bg-navy-900/50 px-4 py-16 md:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionHeader as="h2" number="03" label="Targeted schemes" title="Supported Entry Schemes" description="Open any entry scheme to see its syllabus details and mock test series." className="mb-12" />

            <React.Suspense fallback={<EntrySchemesSkeleton />}>
              <EntrySchemes />
            </React.Suspense>
          </div>
        </section>

        {/* Roadmap Timeline */}
        <section id="roadmap" className="border-t border-steel-700">
          <TimelineDemo />
        </section>

        {/* Stacked Sections Interactive Demo */}
        <section>
          <StackedSectionsDemo />
        </section>
      </main>

    </div>
  );
}