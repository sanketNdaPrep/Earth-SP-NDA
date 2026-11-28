"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Icons } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;

export interface DialogContentProps {
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

/** A centred pop-up with a title, a close button, and a dimmed page behind it. Esc and a click outside close it. */
export function DialogContent({ title, description, className, children }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm" />
      <DialogPrimitive.Content
        className={cn(
          "dialog-content fixed inset-x-4 inset-y-0 z-50 m-auto h-fit max-h-dvh max-w-lg overflow-y-auto",
          "rounded-card border border-steel-700 bg-navy-900 p-6 shadow-panel sm:p-8",
          className,
        )}
      >
        <DialogPrimitive.Close
          aria-label="Close"
          className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-full text-steel-300 transition-colors hover:bg-navy-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
        >
          <Icons.close className="size-5" />
        </DialogPrimitive.Close>
        <DialogPrimitive.Title className="pr-10 font-display text-3xl font-bold tracking-tight text-white">{title}</DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className="mt-2 text-sm leading-relaxed text-steel-300">{description}</DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        )}
        <div className="mt-6">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
