import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "gold" | "emerald" | "steel";

interface AvatarDef {
  id: number;
  label: string;
  tone: Tone;
  /** SVG children drawn on a 24 by 24 grid, stroke only. */
  art: React.ReactNode;
}

/** The 12 regimental crests. The id (1 to 12) is what gets saved to profiles.avatar_id. Ids 1 and 3 to 8 keep the icons chosen earlier. */
export const AVATARS: readonly AvatarDef[] = [
  {
    id: 1,
    label: "NDA Crest",
    tone: "gold",
    art: (
      <>
        <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z" />
        <circle cx="12" cy="11" r="2" />
      </>
    ),
  },
  { id: 2, label: "Infantry", tone: "gold", art: <path d="M6 6l12 12M18 6L6 18M9 4h6" /> },
  {
    id: 3,
    label: "Compass",
    tone: "emerald",
    art: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" />
      </>
    ),
  },
  { id: 4, label: "Air Force", tone: "steel", art: <path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3z" /> },
  { id: 5, label: "Mountain", tone: "emerald", art: <path d="M3 19l6-10 4 6 3-4 5 8H3z" /> },
  {
    id: 6,
    label: "Naval",
    tone: "steel",
    art: (
      <>
        <circle cx="12" cy="5" r="2" />
        <path d="M12 7v13M8 11h8M5 13a7 7 0 0 0 14 0" />
      </>
    ),
  },
  { id: 7, label: "Signals", tone: "gold", art: <path d="M13 2L5 14h6l-1 8 8-12h-6l1-8z" /> },
  {
    id: 8,
    label: "Marksman",
    tone: "emerald",
    art: (
      <>
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      </>
    ),
  },
  {
    id: 9,
    label: "Para Wings",
    tone: "steel",
    art: (
      <>
        <path d="M2 11c3-3 7-3 10 0 3-3 7-3 10 0" />
        <path d="M12 11v5M9 21l3-5 3 5" />
      </>
    ),
  },
  {
    id: 10,
    label: "Balidaan",
    tone: "gold",
    art: (
      <>
        <path d="M12 2v14M9 6h6" />
        <path d="M12 21l-3-5h6l-3 5z" />
      </>
    ),
  },
  {
    id: 11,
    label: "Armoured",
    tone: "emerald",
    art: (
      <>
        <rect x="3" y="13" width="18" height="5" rx="2.5" />
        <path d="M7 13v-3h8l2 3M15 10l5-2" />
      </>
    ),
  },
  {
    id: 12,
    label: "Artillery",
    tone: "steel",
    art: (
      <>
        <circle cx="9" cy="16" r="4" />
        <path d="M11 13l8-8 2 2-8 8" />
      </>
    ),
  },
] as const;

const TONES: Record<Tone, string> = {
  gold: "border-gold-400/40 bg-gold-400/15 text-gold-300",
  emerald: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300",
  steel: "border-steel-500/50 bg-steel-700/60 text-steel-100",
};

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-20 text-xl",
} as const;

/** Two letters from a name, or from the email when there is no name. */
export function getInitials(name?: string | null, email?: string | null) {
  const source = (name ?? "").trim() || (email ?? "").split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[1][0];
  return letters.toUpperCase();
}

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 1 to 12. Leave empty to show initials. */
  avatarId?: number | null;
  /** An uploaded photo. It wins over the crest when set. */
  imageUrl?: string | null;
  name?: string | null;
  email?: string | null;
  size?: keyof typeof SIZES;
}

/** Round avatar: the uploaded photo, else the chosen crest, else initials. */
export function Avatar({ avatarId, imageUrl, name, email, size = "md", className, ...props }: AvatarProps) {
  const def = AVATARS.find((a) => a.id === avatarId);
  const base = "inline-flex shrink-0 items-center justify-center rounded-full border font-bold";

  if (imageUrl) {
    return (
      <span role="img" aria-label={name || email || "Profile photo"} className={cn(base, "overflow-hidden border-steel-700 bg-navy-800", SIZES[size], className)} {...props}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="" className="size-full object-cover" />
      </span>
    );
  }

  if (!def) {
    return (
      <span
        role="img"
        aria-label={name || email || "Profile"}
        className={cn(base, TONES.gold, SIZES[size], className)}
        {...props}
      >
        {getInitials(name, email)}
      </span>
    );
  }

  return (
    <span role="img" aria-label={`${def.label} avatar`} className={cn(base, TONES[def.tone], SIZES[size], className)} {...props}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-3/5"
      >
        {def.art}
      </svg>
    </span>
  );
}
