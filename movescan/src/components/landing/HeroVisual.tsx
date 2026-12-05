import type { CSSProperties } from "react";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { formatNumber, type Dict } from "@/lib/i18n";
import { ROOM_PHONE } from "@/content/roomScene";
import { SAMPLE_SCENE } from "@/content/sampleInventory";
import type { Detection } from "./CameraView";
import { SceneOverlay } from "./SceneOverlay";

/** Short label for a sample row: "Regal · 0,9 m³", "Umzugskarton ×5 · 0,3 m³". */
export function shortLabel(it: Item | undefined, locale: Locale) {
  if (!it) return "";
  const short = it.name
    .split(" (")[0]!
    .replace(/ 3-Sitzer| 4×4| 2×3 m| gerahmt/g, "")
    .replace(/^3-seat sofa$/, "Sofa")
    .replace(/^Framed print$/, "Print");
  return `${short}${it.qty > 1 ? ` ×${it.qty}` : ""} · ${formatNumber(it.qty * it.volumeM3, locale)} m³`;
}

/** Labelled frames for the capture screen's demo camera (sofa, table, shelf, book boxes). */
export function detectionsFor(items: Item[], locale: Locale): Detection[] {
  const at = (name: (typeof SAMPLE_SCENE)[number]) => {
    const i = SAMPLE_SCENE.indexOf(name);
    const { rect } = ROOM_PHONE.objects[name];
    return { label: shortLabel(items[i], locale), ...rect };
  };
  return [at("shelf"), at("sofa"), at("table"), { ...at("boxes"), labelBelow: true }];
}

/** The objects the phone demo paints, in order, with how many items each one adds to the counter. */
const HERO_ORDER = ["shelf", "sofa", "table", "boxes", "lamp", "print", "rug"] as const;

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
 * Hero visual: one phone that tells the whole story on a 12 s loop (pure CSS, globals.css "Hero demo"),
 * modelled on Brickit's scan: film → the frame freezes and dims → the AI paints each object and numbers it
 * while a counter climbs → ✓ → the result sheet slides up. Base styles are the final frame, so reduced
 * motion and no-animation both show the outcome.
 */
export function PhoneDemo({
  t, locale, totals, price, className = "",
}: { t: Dict; locale: Locale; totals: Totals; price: { lowEur: number; highEur: number }; className?: string }) {
  const m = t.landing.mock;
  const load = loadPercent(totals);
  const n = (v: number) => formatNumber(v, locale);
  const marks = HERO_ORDER.map((name, i) => ({ name, n: i + 1 }));
  return (
    <div className={`ms-demo relative aspect-[9/18.6] rounded-[2.9rem] bg-[#121110] p-[7px] ring-1 ring-white/[0.12] ${className}`} aria-hidden="true">
      <div className="relative h-full w-full overflow-hidden rounded-[2.45rem] bg-black [container-type:inline-size]">
        {/* camera: drifts while filming, holds still while the AI works, then moves up for the sheet */}
        <div className="ms-h-cam absolute inset-x-0 top-0 h-full">
          <SceneOverlay scene={ROOM_PHONE} src="/scan/room.webp" marks={marks} mode="hero" className="h-full w-full" priority badge={10} />
        </div>

        {/* viewfinder chrome, only while filming */}
        <div className="ms-h-finder pointer-events-none absolute inset-0">
          <span className="absolute left-[6%] top-[7%] inline-flex items-center gap-[1.6cqw] rounded-full bg-black/60 px-[3cqw] py-[1.2cqw] text-[3.6cqw] font-medium text-white">
            <span className="size-[1.8cqw] rounded-full bg-red-500" />
            REC <span className="ms-h-time tabular" />
          </span>
          <span className="ms-h-brackets absolute inset-x-[12%] top-[24%] bottom-[30%]">
            <span className="absolute left-0 top-0 size-[8cqw] rounded-tl-[3cqw] border-l-[0.8cqw] border-t-[0.8cqw] border-white" />
            <span className="absolute right-0 top-0 size-[8cqw] rounded-tr-[3cqw] border-r-[0.8cqw] border-t-[0.8cqw] border-white" />
            <span className="absolute bottom-0 left-0 size-[8cqw] rounded-bl-[3cqw] border-b-[0.8cqw] border-l-[0.8cqw] border-white" />
            <span className="absolute bottom-0 right-0 size-[8cqw] rounded-br-[3cqw] border-b-[0.8cqw] border-r-[0.8cqw] border-white" />
          </span>
          <span className="absolute bottom-[5%] left-1/2 grid size-[17cqw] -translate-x-1/2 place-items-center rounded-full border-[0.9cqw] border-white">
            <span className="size-[12cqw] rounded-full bg-red-500" />
          </span>
        </div>
        <div className="ms-h-flash pointer-events-none absolute inset-0 bg-white" />

        {/* counting HUD (Brickit): number climbs as objects light up, then one ✓ */}
        <div className="ms-h-hud absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/85 via-black/50 to-transparent px-[7cqw] pb-[8cqw] pt-[16cqw]">
          <div>
            <p className="ms-h-count tabular font-display text-[15cqw] font-semibold leading-none tracking-[-0.04em]" />
            <p className="mt-[1.5cqw] text-[3.8cqw] text-white/70">{m.detecting}</p>
          </div>
          <span className="ms-h-ok grid size-[15cqw] place-items-center rounded-full bg-sand text-black">
            <svg viewBox="0 0 24 24" className="size-[7cqw]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          </span>
        </div>

        {/* result sheet */}
        <div className="ms-h-sheet absolute inset-x-0 bottom-0 rounded-t-[7cqw] bg-coal-900 px-[6cqw] pb-[7cqw] pt-[3cqw] ring-1 ring-white/[0.06]">
          <div className="mx-auto h-[1cqw] w-[11cqw] rounded-full bg-white/20" />
          <p className="mt-[4.5cqw] text-[3.6cqw] text-white/50">{m.volume} · {m.sample}</p>
          <p className="tabular mt-[1cqw] font-display text-[16cqw] font-semibold leading-none tracking-[-0.04em]">
            {n(totals.volumeM3)}<span className="ml-[1.4cqw] text-[6.5cqw] font-medium text-white/50">m³</span>
          </p>
          <p className="mt-[2cqw] text-[3.8cqw] text-white/60">{t.result.vehicles[totals.vehicle]} · {totals.itemCount} {t.result.items}</p>
          <div className="mt-[3.5cqw] h-[1.4cqw] overflow-hidden rounded-full bg-white/10">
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
        <div className="ms-h-black pointer-events-none absolute inset-0 bg-black" />
        <div className="absolute left-1/2 top-[1.6%] h-[3.4%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}
