"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/ui/icons";

const EXAM_WORDS = ["NDA", "CDS", "AFCAT"] as const;

const BRIEF_TABS = [
  {
    id: "schemes",
    label: "SCHEMES",
    title: "3 entry schemes",
    description: "NDA · CDS · AFCAT. Open any scheme for syllabus details and mock test series.",
  },
  {
    id: "mocks",
    label: "MOCKS",
    title: "UPSC-pattern timed mocks",
    description: "Chapter-wise PYQ vaults, sectional drills, and real negative-marking simulation.",
  },
  {
    id: "review",
    label: "REVIEW",
    title: "Every answer reviewed",
    description: "Go through each answer after a test with stepwise solutions and see where you stand.",
  },
] as const;

const ENTRIES = [
  { name: "NDA", full: "National Defence Academy", href: "/exams/nda", image: "/images/badges/nda-circle.webp", alt: "A cadet facing the academy building as jets fly past" },
  { name: "CDS", full: "Combined Defence Services", href: "/exams/cds", image: "/images/badges/cds-circle.webp", alt: "Tri-service badge with swords, wings and an anchor" },
  { name: "AFCAT", full: "Air Force Common Admission Test", href: "/exams/afcat", image: "/images/badges/afcat-circle.webp", alt: "A fighter jet on a wet runway at sunset" },
];

/** How long the headline word and the brief tab stay before changing, in milliseconds. */
const WORD_MS = 2400;
const TAB_MS = 3600;

/** Home hero: crest, headline that cycles NDA / CDS / AFCAT, the three buttons, a brief card that cycles its tabs, and the N, C, A entry circles. */
export function Hero() {
  const [wordIdx, setWordIdx] = React.useState(0);
  const [tabIdx, setTabIdx] = React.useState(0);

  React.useEffect(() => {
    const id = window.setInterval(() => setWordIdx((prev) => (prev + 1) % EXAM_WORDS.length), WORD_MS);
    return () => window.clearInterval(id);
  }, []);

  // Restarts whenever a tab is picked by hand, so the card never jumps right after a click.
  React.useEffect(() => {
    const id = window.setInterval(() => setTabIdx((prev) => (prev + 1) % BRIEF_TABS.length), TAB_MS);
    return () => window.clearInterval(id);
  }, [tabIdx]);

  const activeTab = BRIEF_TABS[tabIdx];

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden bg-navy-950">
        {/* Academy building: one picture per theme. On phones it sits at the top at its own shape, whole; from sm up it fills the section. */}
        <div aria-hidden="true" className="hero-art pointer-events-none absolute inset-x-0 top-0 opacity-40 light:hidden">
          <Image src="/images/hero/academy-bg-dark.webp" alt="" fill sizes="100vw" quality={75} className="hero-art-img object-cover" />
        </div>
        <div aria-hidden="true" className="hero-art pointer-events-none absolute inset-x-0 top-0 hidden opacity-25 light:block">
          <Image src="/images/hero/academy-bg-light.webp" alt="" fill sizes="100vw" quality={75} className="hero-art-img object-cover" />
        </div>
        <div aria-hidden="true" className="hero-art pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b from-transparent from-60% to-navy-950 to-100%" />

        <div className="relative mx-auto max-w-4xl px-4 pb-12 pt-6 text-center sm:pt-12">
          <div className="relative mx-auto size-16 overflow-hidden rounded-full border-2 border-gold-400 bg-navy-950 shadow-glow">
            <Image src="/images/hero/crest-dark.webp" alt="Tri-Service Crest" fill sizes="64px" priority className="rounded-full object-cover light:hidden" />
            <Image src="/images/hero/crest-light.webp" alt="Tri-Service Crest" fill sizes="64px" className="hidden rounded-full object-cover light:block" />
          </div>

          <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-gold-400">Targeting NDA I &amp; II 2027</p>

          <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-white min-[340px]:text-3xl min-[400px]:text-4xl sm:text-6xl">
            <span className="whitespace-nowrap">
              Crack the{" "}
              {/* All three words share one grid cell, so the cell is always as wide as the longest (AFCAT) and the line never changes. */}
              <span className="inline-grid align-baseline">
                <span aria-hidden="true" className="invisible col-start-1 row-start-1">AFCAT</span>
                <span className="col-start-1 row-start-1 inline-grid text-center">
                  <AnimatePresence initial={false} mode="sync">
                    <motion.span
                      key={EXAM_WORDS[wordIdx]}
                      initial={{ opacity: 0, y: 8, filter: "blur(2px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
                      transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
                      className="col-start-1 row-start-1 inline-block text-gold-400"
                    >
                      {EXAM_WORDS[wordIdx]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>{" "}
              written.
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-steel-300 sm:text-base">
            One platform for every defence entry. Practice, timed mocks, and instant answer review.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
            <Button asChild size="lg">
              <Link href="/register">
                Start Free Practice
                <Icons.arrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="#roadmap">Exam Roadmap</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/study-material">Free Study Material</Link>
            </Button>
          </div>

          {/* Platform brief: three tabs that change by themselves, or when picked. */}
          <div className="mt-7 rounded-2xl border border-steel-700 bg-navy-900/95 p-4 text-left shadow-panel backdrop-blur-sm">
            <div role="tablist" aria-label="Platform brief" className="grid grid-cols-3 gap-1 rounded-xl bg-navy-800 p-1 font-mono text-xs font-bold tracking-wider">
              {BRIEF_TABS.map((tab, idx) => {
                const isActive = idx === tabIdx;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setTabIdx(idx)}
                    className={
                      isActive
                        ? "rounded-lg bg-btn py-1.5 text-center text-btn-ink shadow-sm transition-all"
                        : "rounded-lg py-1.5 text-center text-steel-300 transition-all hover:text-white"
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div role="tabpanel" aria-live="off" className="mt-3.5 min-h-16">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                >
                  <div className="font-display text-lg font-bold text-white">{activeTab.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-steel-300 sm:text-sm">{activeTab.description}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-3 h-0.5 w-full overflow-hidden rounded-full bg-navy-800">
              <motion.div key={activeTab.id} initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: TAB_MS / 1000, ease: "linear" }} className="h-full bg-gold-400" />
            </div>
          </div>

          <nav aria-label="Entry schemes" className="mx-auto mt-12 max-w-3xl">
            <ul className="grid grid-cols-3 gap-4">
              {ENTRIES.map((e) => (
                <li key={e.name}>
                  <Link href={e.href} className="group flex flex-col items-center gap-3 text-center focus-visible:outline-none">
                    <span className="relative size-20 shrink-0 overflow-hidden rounded-full border-2 border-gold-400 shadow-glow transition-transform group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-gold-300 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-navy-950 sm:size-24">
                      <Image src={e.image} alt={e.alt} fill sizes="96px" quality={80} className="rounded-full object-cover object-center" />
                    </span>
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-white">{e.name}</span>
                    <span className="hidden text-xs text-steel-300 sm:block">{e.full}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </MotionConfig>
  );
}
