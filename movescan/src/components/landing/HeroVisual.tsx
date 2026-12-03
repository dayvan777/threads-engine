import { Boxes, Euro, Truck, Users, Weight } from "lucide-react";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent, priceGuideDE } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { CameraView, DETECTION_BOXES, type Detection } from "./CameraView";

function groupByRoom(items: Item[]) {
  const map = new Map<string, Item[]>();
  for (const it of items) map.set(it.room, [...(map.get(it.room) ?? []), it]);
  return [...map.entries()];
}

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

export function Phone({ t, locale, items, className }: Omit<Props, "totals"> & { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <div className="rounded-[2.6rem] bg-ink-950 p-[9px] shadow-[0_50px_100px_-30px_rgba(10,18,32,0.55),0_0_0_1px_rgba(255,255,255,0.08)_inset] ring-1 ring-ink-950/10">
        <div className="relative aspect-[360/600] overflow-hidden rounded-[2.1rem] bg-ink-900">
          <CameraView detections={detectionsFor(items, locale)} live={t.landing.mock.live} frame={t.landing.mock.frame} />
          <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-ink-950" />
        </div>
      </div>
    </div>
  );
}

function Tile({ icon, label, value, sub, children }: { icon: React.ReactNode; label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
        {icon}
        {label}
      </div>
      <p className="tabular mt-2 text-[15px] font-semibold leading-snug text-text">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-500">{sub}</p>}
      {children}
    </div>
  );
}

/** The result screen as it looks on a laptop, filled with the example flat. */
export function ResultWindow({ t, locale, items, totals, inset }: Props & { inset?: string }) {
  const m = t.landing.mock;
  const price = priceGuideDE(totals);
  const load = loadPercent(totals);
  const rooms = groupByRoom(items);
  const shown = rooms.slice(0, 2);
  const shownUnits = shown.reduce((n, [, l]) => n + l.reduce((q, it) => q + it.qty, 0), 0);
  const vehicle = `${totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}${t.result.vehicles[totals.vehicle]}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-[0_40px_80px_-40px_rgba(10,18,32,0.35),0_12px_24px_-12px_rgba(10,18,32,0.12)]" aria-hidden="true">
      <div className="flex items-center gap-3 border-b border-ink-200 bg-ink-100/70 px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-ink-300" />
          <span className="size-2.5 rounded-full bg-ink-300" />
          <span className="size-2.5 rounded-full bg-ink-300" />
        </div>
        <div className="mx-auto rounded-md border border-ink-200 bg-white px-16 py-1 font-mono text-[11px] text-ink-500">{m.url}</div>
        <div className="w-10" />
      </div>

      <div className={`grid gap-5 p-5 md:grid-cols-[1fr_1.15fr] md:p-6 ${inset ?? ""}`}>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-text">{m.title}</p>
            <span className="rounded-full bg-lime-100 px-2 py-0.5 text-[11px] font-semibold text-lime-700">{m.sample}</span>
          </div>
          <p className="mt-1 text-xs text-ink-500">
            {fmt(m.rooms, { n: rooms.length })} · {fmt(m.items, { n: totals.itemCount })}
          </p>

          <div className="mt-4 rounded-xl bg-ink-950 p-5 text-white">
            <p className="text-xs font-medium text-ink-400">{m.volume}</p>
            <p className="tabular mt-1 text-5xl font-semibold tracking-tight">
              {formatNumber(totals.volumeM3, locale)}
              <span className="ml-1 text-2xl text-ink-400">m³</span>
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-lime" style={{ width: `${load}%` }} />
            </div>
            <p className="mt-2 text-xs text-ink-400">
              {vehicle} · {fmt(m.load, { p: load })}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Tile icon={<Truck className="size-3.5" />} label={t.result.vehicle} value={vehicle} />
            <Tile
              icon={<Users className="size-3.5" />}
              label={m.crew}
              value={fmt(t.result.helpers, { n: totals.helpers })}
              sub={fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}
            />
            <Tile icon={<Weight className="size-3.5" />} label={m.weight} value={`${formatNumber(totals.weightKg, locale, 0)} kg`} />
            <Tile icon={<Boxes className="size-3.5" />} label={t.result.boxes} value={String(totals.boxes)} />
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-ink-200 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
              <Euro className="size-3.5" />
              {m.price}
            </div>
            <p className="tabular text-lg font-semibold tracking-tight">
              {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} €
            </p>
          </div>
        </div>

        <div className="hidden md:block">
          <p className="text-sm font-semibold">{m.inventory}</p>
          <div className="mt-3 space-y-4">
            {shown.map(([room, list]) => (
              <div key={room}>
                <div className="flex items-baseline justify-between border-b border-ink-200 pb-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{room}</p>
                  <p className="tabular text-xs text-ink-500">
                    {formatNumber(list.reduce((v, it) => v + it.qty * it.volumeM3, 0), locale)} m³
                  </p>
                </div>
                <ul className="divide-y divide-ink-100">
                  {list.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 py-2 text-[13px]">
                      <span className="tabular w-7 shrink-0 text-ink-500">{it.qty}×</span>
                      <span className="min-w-0 flex-1 truncate text-text">{it.name}</span>
                      {it.fragile && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">{m.fragile}</span>}
                      {it.needsDisassembly && <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600">{m.disassembly}</span>}
                      <span className="tabular w-14 shrink-0 text-right text-ink-500">{formatNumber(it.qty * it.volumeM3, locale)} m³</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="text-xs text-ink-500">{fmt(m.more, { n: totals.itemCount - shownUnits })}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
