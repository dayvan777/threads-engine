import { Check, Truck, Users } from "lucide-react";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent, priceGuideDE } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { CameraView, DETECTION_BOXES, type Detection } from "./CameraView";

type Props = { t: Dict; locale: Locale; items: Item[]; totals: Totals };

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

/** Load gauge: a ring that fills to the share of the vehicle the move takes. */
export function Ring({ value, size = 64, stroke = 7 }: { value: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ms-ring)" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
      />
      <defs>
        <linearGradient id="ms-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9f99d" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Phone with the live scan, wrapped in the iridescent AI glow, plus floating glass result cards. */
export function HeroStage({ t, locale, items, totals }: Props) {
  const m = t.landing.mock;
  const price = priceGuideDE(totals);
  const load = loadPercent(totals);
  return (
    <div className="relative mx-auto mb-14 w-[min(280px,72vw)] sm:mb-0 sm:w-[300px] lg:w-[320px]" aria-hidden="true">
      <div className="ms-glow rounded-[3rem]">
        <div className="rounded-[3rem] bg-black p-[9px]">
          <div className="relative aspect-[360/600] overflow-hidden rounded-[2.5rem]">
            <CameraView detections={detectionsFor(items, locale)} live={m.live} frame={m.frame} />
            <div className="absolute left-1/2 top-2.5 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>

      {/* detected count */}
      <div className="ms-glass ms-float absolute -right-6 top-16 hidden items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm text-white sm:flex lg:-right-20">
        <span className="grid size-6 place-items-center rounded-full bg-lime text-ink-950">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
        {fmt(t.landing.bento.detected, { n: totals.itemCount })}
      </div>

      {/* volume */}
      <div className="ms-glass absolute bottom-32 -left-7 rounded-3xl p-3.5 text-white sm:-left-24 sm:bottom-24 sm:p-4 lg:-left-36">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">{m.volume}</p>
        <div className="mt-1 flex items-center gap-3">
          <p className="tabular text-3xl font-semibold tracking-tight sm:text-4xl">
            {formatNumber(totals.volumeM3, locale)}
            <span className="ml-1 text-lg text-white/50">m³</span>
          </p>
          <div className="relative hidden sm:block">
            <Ring value={load} size={52} stroke={6} />
            <span className="tabular absolute inset-0 grid place-items-center text-[11px] font-semibold">{load}%</span>
          </div>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
          <Truck className="size-3.5" /> {t.result.vehicles[totals.vehicle]}
        </p>
      </div>

      {/* price + crew */}
      <div className="ms-glass ms-float absolute -bottom-10 -right-7 rounded-3xl p-3.5 text-white sm:-right-16 sm:bottom-8 sm:p-4 lg:-right-28">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">{m.price}</p>
        <p className="tabular mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
          {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} €
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
          <Users className="size-3.5" /> {fmt(t.result.helpers, { n: totals.helpers })} · {fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}
        </p>
      </div>
    </div>
  );
}
