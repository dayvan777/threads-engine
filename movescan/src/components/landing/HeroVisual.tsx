import type { CSSProperties } from "react";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { formatNumber, type Dict } from "@/lib/i18n";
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
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={`-rotate-90 ${className ??""}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8bd8c" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
        className="ms-ring" style={{ "--c": c, "--rd": `${delay}ms` } as CSSProperties}
      />
    </svg>
  );
}

/**
 * Hero visual: one phone that tells the whole story on a 12 s loop (pure CSS, see globals.css "Hero demo"):
 * viewfinder → furniture gets framed → "Analysiere 0–100 %" → result sheet slides up.
 * Default styles are the final frame, so reduced motion and no-CSS-animation both show the result.
 */
export function PhoneDemo({
  t, locale, items, totals, price, className = "",
}: { t: Dict; locale: Locale; items: Item[]; totals: Totals; price: { lowEur: number; highEur: number }; className?: string }) {
  const m = t.landing.mock;
  const load = loadPercent(totals);
  const n = (v: number) => formatNumber(v, locale);
  return (
    <div className={`ms-demo relative aspect-[9/18.6] rounded-[2.9rem] bg-[#121212] p-[7px] ring-1 ring-white/[0.12] ${className}`} aria-hidden="true">
      <div className="relative h-full w-full overflow-hidden rounded-[2.45rem] bg-black [container-type:inline-size]">
        {/* camera: zooms out, then moves up to make room for the sheet */}
        <div className="ms-demo-cam absolute inset-x-0 top-0 h-full">
          <CameraView detections={detectionsFor(items, locale).slice(0, 3)} live={m.live} frame={m.frame} chrome={false} loop />
        </div>

        {/* viewfinder chrome, only while filming */}
        <div className="ms-demo-finder pointer-events-none absolute inset-0">
          <span className="absolute left-[6%] top-[7%] inline-flex items-center gap-[1.6cqw] rounded-full bg-black/60 px-[3cqw] py-[1.2cqw] text-[3.6cqw] font-medium text-white">
            <span className="size-[1.8cqw] rounded-full bg-red-500" />
            REC 00:14
          </span>
          <span className="absolute bottom-[5%] left-1/2 grid size-[17cqw] -translate-x-1/2 place-items-center rounded-full border-[0.9cqw] border-white">
            <span className="size-[12cqw] rounded-full bg-red-500" />
          </span>
        </div>

        {/* analysing */}
        <div className="ms-demo-analyze absolute inset-0 flex flex-col items-center justify-center bg-black/75 px-[9cqw] text-center">
          <p className="ms-demo-count tabular font-display text-[19cqw] font-semibold leading-none tracking-[-0.04em]" />
          <p className="mt-[2cqw] text-[4.4cqw] text-white/70">{m.analyzing} …</p>
          <div className="mt-[5cqw] h-[1cqw] w-full overflow-hidden rounded-full bg-white/15">
            <div className="ms-demo-bar h-full origin-left rounded-full bg-sand" />
          </div>
          <ul className="mt-[6cqw] w-full space-y-[2.6cqw] text-left text-[4cqw] text-white/80">
            {t.scan.analyzingSteps.map((s, i) => (
              <li key={s} className="flex items-center justify-between">
                {s}
                <span className={`ms-demo-t${i + 1} grid size-[4.6cqw] place-items-center rounded-full bg-sand text-black`}>
                  <svg viewBox="0 0 12 12" className="size-[3cqw]" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" /></svg>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* result sheet */}
        <div className="ms-demo-sheet absolute inset-x-0 bottom-0 rounded-t-[7cqw] bg-night-900 px-[6cqw] pb-[7cqw] pt-[3cqw] ring-1 ring-white/[0.06]">
          <div className="mx-auto h-[1cqw] w-[11cqw] rounded-full bg-white/20" />
          <p className="mt-[4.5cqw] text-[3.6cqw] text-white/50">{m.volume} · {m.sample}</p>
          <p className="tabular mt-[1cqw] font-display text-[16cqw] font-semibold leading-none tracking-[-0.04em]">
            {n(totals.volumeM3)}<span className="ml-[1.4cqw] text-[6.5cqw] font-medium text-white/50">m³</span>
          </p>
          <p className="mt-[2cqw] text-[3.8cqw] text-white/60">{t.result.vehicles[totals.vehicle]} · {totals.itemCount} {t.result.items}</p>
          <div className="mt-[3.5cqw] h-[1cqw] overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-sand" style={{ width: `${load}%` }} />
          </div>
          <dl className="mt-[5cqw] grid grid-cols-3 gap-[2cqw] border-t border-white/[0.08] pt-[4cqw]">
            {[
              [t.landing.bento.helpersLabel, n(totals.helpers)],
              [t.landing.bento.hoursLabel, n(totals.crewHours)],
              [t.landing.features[4]?.title ?? "€", `${n(price.lowEur)}–${n(price.highEur)} €`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[3.3cqw] text-white/45">{k}</dt>
                <dd className="tabular mt-[0.8cqw] text-[5cqw] font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* fade to black between loops */}
        <div className="ms-demo-black pointer-events-none absolute inset-0 bg-black" />
        <div className="absolute left-1/2 top-[1.6%] h-[3.4%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}
