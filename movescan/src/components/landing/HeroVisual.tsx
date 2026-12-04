import type { CSSProperties } from "react";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { formatNumber, type Dict } from "@/lib/i18n";
import { CountUp } from "@/components/motion/CountUp";
import { CameraView, DETECTION_BOXES, type Detection } from "./CameraView";

export function detectionsFor(items: Item[], locale: Locale): Detection[] {
  const label = (i: number) => {
    const it = items[i];
    if (!it) return "";
    const short = it.name.split(" (")[0]!.replace(/ 3-Sitzer| 4×4/g, "").replace(/^3-seat (.)/, (_, c: string) => c.toUpperCase());
    return `${short}${it.qty > 1 ? ` ×${it.qty}` : ""} · ${formatNumber(it.qty * it.volumeM3, locale)} m³`;
  };
  // indices into the sample inventory: sofa 0, coffee table 1, shelf 3, book boxes 4
  return [
    { label: label(3), ...DETECTION_BOXES.shelf },
    { label: label(0), ...DETECTION_BOXES.sofa },
    { label: label(1), ...DETECTION_BOXES.table },
    { label: label(4), ...DETECTION_BOXES.boxes },
  ];
}

/** Thin score ring that fills to `value` % (animated by .ms-ring once its section is in view). */
export function Ring({
  value, size = 64, stroke = 4, delay = 200, className,
}: { value: number; size?: number; stroke?: number; delay?: number; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={`-rotate-90 ${className ?? ""}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8bd8c" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
        className="ms-ring" style={{ "--c": c, "--rd": `${delay}ms` } as CSSProperties}
      />
    </svg>
  );
}

/** Hero visual: the room as a photo, AI frames appearing one by one, the result reading out below. */
export function HeroPanel({ t, locale, items, totals }: { t: Dict; locale: Locale; items: Item[]; totals: Totals }) {
  const m = t.landing.mock;
  const load = loadPercent(totals);
  return (
    <div className="ms-rise relative" style={{ "--d": "250ms" } as CSSProperties} aria-hidden="true">
      <div className="ms-breathe pointer-events-none absolute -inset-10 -z-10 rounded-full bg-sand/10 blur-[90px]" />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[5/6] lg:aspect-[4/5]">
        <CameraView detections={detectionsFor(items, locale).slice(0, 3)} live={m.live} frame={m.frame} />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
          <div>
            <p className="ms-label">{m.volume}</p>
            <p className="tabular mt-1 text-6xl font-extralight leading-none tracking-[-0.04em] text-white sm:text-7xl">
              <CountUp value={totals.volumeM3} locale={locale} digits={1} delay={900} />
              <span className="ml-1.5 text-2xl font-light text-white/50">m³</span>
            </p>
            <p className="mt-2.5 text-sm text-white/55">
              {t.result.vehicles[totals.vehicle]} · {totals.itemCount} {t.result.items}
            </p>
          </div>
          <div className="relative shrink-0">
            <Ring value={load} size={88} stroke={4} delay={1100} />
            <span className="absolute inset-0 grid place-items-center text-center">
              <span>
                <span className="tabular block text-xl font-light leading-none">{load}%</span>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.14em] text-white/45">{t.landing.bento.load}</span>
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
