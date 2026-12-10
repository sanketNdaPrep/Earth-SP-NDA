"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

interface ReaderOverlayProps {
  /** For example "Page 3 of 20". */
  status: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  /** Leaves reading mode and goes back to the normal view. */
  onExit: () => void;
}

/**
 * The only thing on screen besides the page while reading like a book: tap the left or right side (or swipe, or use the arrow keys)
 * to turn the page. A small bar with the page number and the way out shows when you move or tap, and fades after a moment.
 */
export function ReaderOverlay({ status, canPrev, canNext, onPrev, onNext, onExit }: ReaderOverlayProps) {
  const [shown, setShown] = React.useState(true);
  const timer = React.useRef<number | null>(null);
  const start = React.useRef<{ x: number; y: number } | null>(null);

  const wake = React.useCallback(() => {
    setShown(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(false), 2600);
  }, []);

  React.useEffect(() => {
    // It starts shown; this only starts the countdown to hide it.
    timer.current = window.setTimeout(() => setShown(false), 2600);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      className="absolute inset-0 z-10 select-none"
      onPointerMove={wake}
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const from = start.current;
        start.current = null;
        if (!from) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - from.x;
        const dy = t.clientY - from.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0 && canNext) onNext();
          if (dx > 0 && canPrev) onPrev();
          wake();
        }
      }}
    >
      <button type="button" aria-label="Previous page" disabled={!canPrev} onClick={() => { onPrev(); wake(); }} className="absolute inset-y-0 left-0 w-1/4 cursor-w-resize disabled:cursor-default" />
      <button type="button" aria-label="Show controls" onClick={wake} className="absolute inset-y-0 left-1/4 w-1/2 cursor-default" />
      <button type="button" aria-label="Next page" disabled={!canNext} onClick={() => { onNext(); wake(); }} className="absolute inset-y-0 right-0 w-1/4 cursor-e-resize disabled:cursor-default" />

      <div className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}>
        <span className="rounded-full bg-navy-900/90 px-3 py-1.5 font-mono text-xs text-steel-100 shadow-panel" aria-live="polite">
          {status}
        </span>
        <Button variant="outline" size="sm" onClick={onExit} className={shown ? "pointer-events-auto" : "pointer-events-none"} aria-label="Minimise and go back to the normal view" title="Minimise (Esc)">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          </svg>
          Minimise
        </Button>
      </div>
      <div className={`pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3 transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}>
        <p className="rounded-full bg-navy-900/90 px-3 py-1.5 text-center font-mono text-xs text-steel-300 shadow-panel">Tap the sides, swipe or use the arrow keys to turn the page</p>
      </div>
    </div>
  );
}
