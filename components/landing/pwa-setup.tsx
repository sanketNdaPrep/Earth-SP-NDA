"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { footerShownOn } from "@/lib/footer-paths";

/** The event Chrome on Android fires when the site can be installed. It is not in the standard type list. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "pwa-install-dismissed";

/** Registers the small offline helper and, on the public pages only, offers an "Install app" bar once. */
export function PwaSetup() {
  const path = usePathname() ?? "/";
  const [prompt, setPrompt] = React.useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = React.useState(true);

  React.useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      dismissed = false;
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
      setHidden(dismissed);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const close = () => {
    setHidden(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Not remembering the choice is fine.
    }
  };

  if (!prompt || hidden || !footerShownOn(path)) return null;

  return (
    <div role="dialog" aria-label="Install the app" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-steel-700 bg-navy-900 p-3 shadow-panel">
      <p className="min-w-0 flex-1 text-sm text-steel-100">Install EARTH SP NDA on your phone for quick access.</p>
      <Button
        size="sm"
        onClick={() => {
          void prompt.prompt();
          void prompt.userChoice.finally(() => {
            setPrompt(null);
          });
        }}
      >
        Install
      </Button>
      <Button variant="outline" size="sm" onClick={close} aria-label="Not now">
        Not now
      </Button>
    </div>
  );
}
