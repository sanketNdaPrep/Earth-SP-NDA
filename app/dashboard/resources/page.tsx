import * as React from "react";
import type { Metadata } from "next";
import { MaterialLibrary } from "@/components/study-material/material-library";

export const metadata: Metadata = { title: "Study Materials" };

/** The same library the public page shows, inside the student dashboard. */
export default function StudyMaterialsPage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-widest text-gold-300">Revision Library</p>
        <h1 className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Study Materials</h1>
        <p className="mt-1 text-sm text-steel-300">Notes, flashcards and papers uploaded by your instructors.</p>
      </div>
      <React.Suspense fallback={null}>
        <MaterialLibrary />
      </React.Suspense>
    </div>
  );
}
