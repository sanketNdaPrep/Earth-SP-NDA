"use client";

import * as React from "react";

interface PinchOptions {
  min: number;
  max: number;
  /** Turns the hook off, for example while the viewer is not in the mode that zooms. */
  enabled?: boolean;
}

/**
 * Pinch with two fingers to zoom in and out. While the fingers move, the page is scaled with a cheap transform so it follows them;
 * when they lift, the real zoom is set (so the page is drawn sharp again) and the view is kept under the fingers.
 * Inside the container, mark the element that scrolls with data-pinch-scroll and the content that grows with data-pinch-target.
 */
export function usePinchZoom(containerRef: React.RefObject<HTMLElement | null>, zoom: number, onZoom: (next: number) => void, { min, max, enabled = true }: PinchOptions) {
  const zoomRef = React.useRef(zoom);
  const onZoomRef = React.useRef(onZoom);
  React.useEffect(() => {
    zoomRef.current = zoom;
    onZoomRef.current = onZoom;
  });

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;
    let startDist = 0;
    let startZoom = 1;
    let ratio = 1;
    let pinching = false;
    let centre = { x: 0, y: 0 };
    let from = { left: 0, top: 0 };

    const scroller = () => (el.matches("[data-pinch-scroll]") ? el : el.querySelector<HTMLElement>("[data-pinch-scroll]"));
    const target = () => el.querySelector<HTMLElement>("[data-pinch-target]");
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const sc = scroller();
      const tg = target();
      if (!sc || !tg) return;
      const rect = sc.getBoundingClientRect();
      pinching = true;
      startDist = Math.max(1, dist(e.touches));
      startZoom = zoomRef.current;
      ratio = 1;
      centre = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top };
      from = { left: sc.scrollLeft, top: sc.scrollTop };
      tg.style.transformOrigin = `${from.left + centre.x}px ${from.top + centre.y}px`;
    };

    const onMove = (e: TouchEvent) => {
      if (!pinching || e.touches.length !== 2) return;
      e.preventDefault();
      ratio = Math.min(max / startZoom, Math.max(min / startZoom, dist(e.touches) / startDist));
      const tg = target();
      if (tg) tg.style.transform = `scale(${ratio})`;
    };

    const onEnd = (e: TouchEvent) => {
      if (!pinching || e.touches.length >= 2) return;
      pinching = false;
      const tg = target();
      const sc = scroller();
      if (tg) {
        tg.style.transform = "";
        tg.style.transformOrigin = "";
      }
      let next = Math.min(max, Math.max(min, startZoom * ratio));
      if (Math.abs(next - 1) < 0.06) next = 1;
      const applied = next / startZoom;
      onZoomRef.current(next);
      // Once the page has grown, keep the spot that was under the fingers where it was.
      if (sc) {
        const { x, y } = centre;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          sc.scrollLeft = (from.left + x) * applied - x;
          sc.scrollTop = (from.top + y) * applied - y;
        }));
      }
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [containerRef, min, max, enabled]);
}
