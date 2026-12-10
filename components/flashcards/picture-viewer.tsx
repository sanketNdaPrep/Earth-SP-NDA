"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/ui/icons";
import { ReaderOverlay } from "@/components/ui/reader-overlay";
import { usePinchZoom } from "@/components/ui/use-pinch-zoom";
import { useFullscreen } from "@/components/ui/use-fullscreen";
import { cn } from "@/lib/utils";
import { DEFAULT_ZOOM, stepZoom } from "@/lib/pdf-view";
import { downloadPicture, downloadSourcePdf } from "@/components/flashcards/download";
import { pictureUrl } from "@/components/flashcards/picture-url";
import { pdfDownloadName } from "@/lib/pdf-upload";
import { stepIndex, type FlashcardImage } from "@/lib/flashcard-images";

interface PictureViewerProps {
  items: readonly FlashcardImage[];
  index: number;
  /** Heading for the open picture, for example "Maths > Trigonometry". */
  label: (item: FlashcardImage) => string;
  onIndex: (next: number) => void;
  onClose: () => void;
  /** File name for downloading the open picture. Leave out to hide the download button. */
  fileName?: (item: FlashcardImage, index: number) => string;
  /** Switches to reading the same cards as a PDF. Leave out to hide the button. */
  onPdfView?: () => void;
  /** True while the PDF is being built. */
  pdfBusy?: boolean;
}

/** A full-screen look at one picture, with next and previous. Esc closes it, the arrow keys move. */
export function PictureViewer({ items, index, label, onIndex, onClose, fileName, onPdfView, pdfBusy }: PictureViewerProps) {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const full = useFullscreen(rootRef);
  const [zoom, setZoom] = React.useState(DEFAULT_ZOOM);
  const [reading, setReading] = React.useState(false);
  const readBoxRef = React.useRef<HTMLDivElement>(null);
  const wasFull = React.useRef(false);
  const fullActive = full.active;
  const fullSupported = full.supported;
  // Reading mode: one picture at a time, nothing else on screen, and browser full screen where there is one.
  const startReading = React.useCallback(() => {
    setZoom(1);
    setReading(true);
    if (fullSupported && !document.fullscreenElement) void rootRef.current?.requestFullscreen().catch(() => undefined);
  }, [fullSupported]);
  const stopReading = React.useCallback(() => {
    setReading(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);
  React.useEffect(() => {
    if (fullActive) wasFull.current = true;
    else if (wasFull.current) {
      wasFull.current = false;
      setReading(false);
    }
  }, [fullActive]);
  const toggleFull = reading ? stopReading : startReading;
  const go = React.useCallback(
    (next: number) => {
      setZoom(1);
      onIndex(next);
    },
    [onIndex],
  );
  const item = items[index];
  usePinchZoom(readBoxRef, zoom, setZoom, { min: 1, max: 4, enabled: reading });
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  const [savingPdf, setSavingPdf] = React.useState(false);

  const savePdf = async () => {
    if (!item?.source_pdf) return;
    setSavingPdf(true);
    setFailed(false);
    try {
      await downloadSourcePdf(item, pdfDownloadName(item.source_name));
    } catch {
      setFailed(true);
    } finally {
      setSavingPdf(false);
    }
  };

  const save = async () => {
    if (!item || !fileName) return;
    setSaving(true);
    setFailed(false);
    try {
      await downloadPicture(item, fileName(item, index));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  React.useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (reading) {
        if (e.key === "Escape" || e.key === "f" || e.key === "F") stopReading();
        else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
          e.preventDefault();
          go(stepIndex(index, 1, items.length));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
          e.preventDefault();
          go(stepIndex(index, -1, items.length));
        } else if (e.key === "+" || e.key === "=") setZoom((z) => stepZoom(Math.max(1, z), 1));
        else if (e.key === "-") setZoom((z) => Math.max(1, stepZoom(z, -1)));
        else if (e.key === "0") setZoom(1);
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(stepIndex(index, 1, items.length));
      if (e.key === "ArrowLeft") go(stepIndex(index, -1, items.length));
      if (e.key === "+" || e.key === "=") setZoom((z) => stepZoom(z, 1));
      if (e.key === "-") setZoom((z) => Math.max(1, stepZoom(z, -1)));
      if (e.key === "f" || e.key === "F") toggleFull();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, go, onClose, toggleFull, reading, stopReading]);

  if (!item) return null;
  const many = items.length > 1;

  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label="Flashcard picture" className="fixed inset-0 z-50 flex flex-col bg-navy-950/95 backdrop-blur-sm">
      <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b border-steel-700/60 px-4 py-3", reading && "hidden")}>
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-semibold uppercase tracking-wider text-gold-300">{label(item)}</p>
          {many ? <p className="font-mono text-xs text-steel-300">{index + 1} of {items.length}</p> : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Zoom">
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(1, stepZoom(z, -1)))} aria-label="Zoom out" disabled={zoom <= 1}>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M5 12h14" />
              </svg>
            </Button>
            <span className="w-12 text-center font-mono text-xs text-steel-300">{Math.round(zoom * 100)}%</span>
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => stepZoom(z, 1))} aria-label="Zoom in">
              <Icons.plus className="size-4" aria-hidden />
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={startReading} title="Read one picture at a time, full screen (F)">
            <Icons.book className="size-4" aria-hidden />
            Reading mode
          </Button>
          {onPdfView ? (
            <Button variant="secondary" size="sm" onClick={onPdfView} loading={pdfBusy} disabled={pdfBusy}>
              <Icons.book className="size-4" aria-hidden />
              {pdfBusy ? "Building PDF" : "PDF view"}
            </Button>
          ) : null}
          {fileName ? (
            <Button variant="primary" size="sm" onClick={save} disabled={saving} aria-label={item.source_pdf ? "Download this page" : "Download this flashcard"}>
              <Icons.download className="size-4" aria-hidden />
              {saving ? "Saving" : item.source_pdf ? "Download this page" : "Download"}
            </Button>
          ) : null}
          {item.source_pdf ? (
            <Button variant="secondary" size="sm" onClick={savePdf} disabled={savingPdf} aria-label="Download the entire PDF">
              <Icons.download className="size-4" aria-hidden />
              {savingPdf ? "Saving" : "Download the entire PDF"}
            </Button>
          ) : null}
          <Button ref={closeRef} variant="outline" size="sm" onClick={onClose} aria-label="Close picture">
            <Icons.close className="size-4" aria-hidden />
            Close
          </Button>
        </div>
      </div>

      {failed ? (
        <p role="alert" className="border-b border-danger-500/40 bg-danger-500/10 px-4 py-2 text-xs font-semibold text-danger-400">
          The download did not work. Check your connection and try again.
        </p>
      ) : null}

      <div className={cn("min-h-0 flex-1 overflow-auto p-4", reading && "hidden")} style={{ touchAction: "pan-x pan-y pinch-zoom" }}>
        <div className={zoom <= 1 ? "flex h-full items-center justify-center" : "mx-auto w-max min-w-full"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pictureUrl(item.image_path)}
            alt={item.caption || label(item)}
            onDoubleClick={() => setZoom((z) => (z >= 2 ? 1 : 2))}
            className={zoom <= 1 ? "max-h-full max-w-full rounded-control object-contain" : "mx-auto block h-auto max-w-none rounded-control"}
            style={zoom <= 1 ? undefined : { width: `${zoom * 100}%` }}
          />
        </div>
      </div>

      {many && !reading ? (
        <div className="flex items-center justify-center gap-3 border-t border-steel-700/60 px-4 py-3">
          <Button variant="outline" onClick={() => go(stepIndex(index, -1, items.length))} aria-label="Previous picture">
            <Icons.arrowLeft className="size-4" aria-hidden />
            Previous
          </Button>
          <Button variant="primary" onClick={() => go(stepIndex(index, 1, items.length))} aria-label="Next picture">
            Next
            <Icons.arrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      ) : null}

      {reading ? (
        <div ref={readBoxRef} className="relative min-h-0 flex-1 bg-black">
          {/* Zoomed in, the picture can be dragged around. */}
          <div key={index} data-pinch-scroll="" className="absolute inset-0 overflow-auto" style={{ touchAction: "pan-x pan-y" }}>
            <div data-pinch-target="" className={zoom <= 1.001 ? "size-full" : "flex min-h-full w-max min-w-full"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pictureUrl(item.image_path)}
                alt={item.caption || label(item)}
                className={zoom <= 1.001 ? "size-full object-contain" : "m-auto block h-auto max-w-none"}
                style={zoom <= 1.001 ? undefined : { width: `${zoom * 100}vw` }}
              />
            </div>
          </div>
          <ReaderOverlay
            status={`${index + 1} of ${items.length}`}
            canPrev={many}
            canNext={many}
            onPrev={() => go(stepIndex(index, -1, items.length))}
            onNext={() => go(stepIndex(index, 1, items.length))}
            onExit={stopReading}
            zoom={zoom}
            onZoomIn={() => setZoom((z) => stepZoom(Math.max(1, z), 1))}
            onZoomOut={() => setZoom((z) => Math.max(1, stepZoom(z, -1)))}
            onZoomToggle={() => setZoom((z) => (z > 1.001 ? 1 : 2))}
          />
        </div>
      ) : null}
    </div>
  );
}
