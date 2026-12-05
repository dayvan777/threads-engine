"use client";
import { useEffect } from "react";

/**
 * One observer for the whole page: adds `.is-in` to `[data-reveal]` / `[data-play]` elements as they scroll
 * into view, and feeds the pointer position to `.ms-tile` spotlights. Renders nothing.
 */
export function MotionObserver() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal], [data-play]");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));

    const move = (ev: PointerEvent) => {
      const tile = (ev.target as Element | null)?.closest?.<HTMLElement>(".ms-tile");
      if (!tile) return;
      const r = tile.getBoundingClientRect();
      tile.style.setProperty("--mx", `${ev.clientX - r.left}px`);
      tile.style.setProperty("--my", `${ev.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return null;
}
