"use client";
import { useEffect, useRef } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A number that counts up once it scrolls into view. The server renders the final value,
 * so the text is right without JavaScript; the count only runs where motion is welcome.
 */
export function CountUp({
  value, locale, digits = 0, duration = 1600, delay = 0, className,
}: { value: number; locale: string; digits?: number; duration?: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const nf = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const final = nf.format(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => el.setAttribute("data-counted", "");
    if (reduced()) {
      el.textContent = final;
      return show();
    }
    let raf = 0;
    let timer = 0;
    const run = () => {
      const start = performance.now() + delay;
      el.textContent = nf.format(0);
      show();
      const tick = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - start) / duration));
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = nf.format(value * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      timer = window.setTimeout(run, 0);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- formatter is derived from locale/digits
  }, [value, locale, digits, duration, delay, final]);

  return (
    <span ref={ref} data-count className={className}>
      {final}
    </span>
  );
}
