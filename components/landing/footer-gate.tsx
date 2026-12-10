"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/landing/site-footer";
import { footerShownOn } from "@/lib/footer-paths";

/** The footer shows only on the public pages (home, exams, study material, support). Everywhere else the page has no footer, links or Admin access. */
export function FooterGate() {
  const path = usePathname() ?? "/";
  if (!footerShownOn(path)) return null;
  return <SiteFooter />;
}
