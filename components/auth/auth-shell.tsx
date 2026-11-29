import * as React from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Icons } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** Field styles shared by every sign-in form. */
export const authInputClass =
  "w-full rounded-tile border border-steel-700 bg-navy-950 px-4 py-3 text-sm text-steel-100 placeholder:text-steel-500 transition-colors focus:border-gold-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/40";
export const authLabelClass = "block text-xs font-semibold uppercase tracking-widest text-steel-300";
export const authHintClass = "text-xs text-steel-500";

export interface AuthShellProps {
  /** Small spaced line above the title, for example "Restricted access // Command center". */
  eyebrow: string;
  title: string;
  description?: string;
  /** Wider card for longer forms. */
  wide?: boolean;
  /** Links under the card. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** The page around every sign-in form: grid background, logo, spaced label, title, a rounded card, and links under it. */
export function AuthShell({ eyebrow, title, description, wide = false, footer, children }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy-950 px-4 py-12 text-steel-100">
      <div aria-hidden="true" className="graticule pointer-events-none absolute inset-0 opacity-60" />
      <ThemeToggle className="absolute right-4 top-4 z-10" />
      <div className={cn("relative z-10 w-full space-y-8", wide ? "max-w-xl" : "max-w-md")}>
        <div className="space-y-4 text-center">
          <Link
            href="/"
            aria-label="EARTH SP NDA home"
            className="mx-auto inline-flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
          >
            <Icons.logo className="size-9 text-gold-400" />
            <span className="whitespace-nowrap font-display text-base font-bold uppercase tracking-widest text-white">EARTH SP NDA</span>
          </Link>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-gold-300">{eyebrow}</p>
          <h1 className="text-balance font-display text-4xl font-bold uppercase leading-none tracking-tight text-white sm:text-5xl">{title}</h1>
          {description ? <p className="mx-auto max-w-sm text-pretty text-sm leading-relaxed text-steel-300">{description}</p> : null}
        </div>
        <div className="rounded-card border border-steel-700/70 bg-navy-900 p-6 shadow-panel sm:p-8">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-steel-300">{footer}</div> : null}
      </div>
    </div>
  );
}

export function AuthMessage({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-tile border p-3 text-xs",
        kind === "success" ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-danger-500/40 bg-danger-500/10 text-danger-400",
      )}
    >
      {kind === "success" ? <Icons.checkCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Icons.info className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <span>{children}</span>
    </div>
  );
}
