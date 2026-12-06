"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

/** Real browser full screen for one element. `supported` is false where the browser has none (iPhone Safari): the viewers already cover the whole window there. */
export function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const [active, setActive] = React.useState(false);
  // These viewers open only after a click, so reading the browser here is safe.
  const [supported] = React.useState(() => typeof document !== "undefined" && Boolean(document.fullscreenEnabled));

  React.useEffect(() => {
    const holder = ref.current;
    const onChange = () => setActive(document.fullscreenElement !== null && document.fullscreenElement === holder);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement === holder) void document.exitFullscreen().catch(() => undefined);
    };
  }, [ref]);

  const toggle = React.useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void ref.current?.requestFullscreen().catch(() => undefined);
  }, [ref]);

  return { active, supported, toggle };
}

/** The Full screen button. Renders nothing where full screen is not available. */
export function FullscreenButton({ active, supported, onToggle }: { active: boolean; supported: boolean; onToggle: () => void }) {
  if (!supported) return null;
  return (
    <Button variant="outline" size="sm" onClick={onToggle} aria-pressed={active} aria-label={active ? "Leave full screen" : "Enter full screen"} title={active ? "Leave full screen (F)" : "Full screen (F)"}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {active ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
      </svg>
      {active ? "Exit full screen" : "Full screen"}
    </Button>
  );
}
