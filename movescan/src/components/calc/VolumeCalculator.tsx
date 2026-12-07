"use client";
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATALOGUE, type CatalogueEntry } from "@/domain/catalogue";
import type { Item } from "@/domain/inventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { VOLUME_ROOMS } from "@/content/calculators";
import { eur } from "@/client/firm/format";
import { formatNumber } from "@/lib/i18n";
import { pillClass, roomImage } from "@/components/mk/ui";
import { Stepper } from "./controls";
import { ResultPanel, ResultRow, VEHICLE } from "./ResultPanel";

const n = (v: number, d = 1) => formatNumber(v, "de", d);
const BY_ID = new Map(CATALOGUE.map((e) => [e.id, e]));
const ROOMS = VOLUME_ROOMS.map((r) => ({ room: r.room, entries: r.ids.map((id) => BY_ID.get(id)).filter((e): e is CatalogueEntry => !!e) }));
const key = (room: string, id: string) => `${room}:${id}`;

/** Room-by-room checklist of common items (the shared catalogue) → live m³, vehicle, crew and price range via computeTotals. */
export function VolumeCalculator() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const box = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin: "0px 0px -40% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { items, totals, price, perRoom } = useMemo(() => {
    const items: Item[] = [];
    const perRoom = new Map<string, { qty: number; vol: number }>();
    for (const { room, entries } of ROOMS) {
      let qty = 0, vol = 0;
      for (const e of entries) {
        const q = counts[key(room, e.id)] ?? 0;
        if (!q) continue;
        qty += q;
        vol += q * e.volumeM3;
        items.push({
          id: key(room, e.id), room, name: e.de, category: e.category, qty: q, volumeM3: e.volumeM3, weightKg: e.weightKg,
          fragile: !!e.fragile, needsDisassembly: !!e.needsDisassembly,
        });
      }
      perRoom.set(room, { qty, vol });
    }
    const totals = computeTotals(items);
    return { items, totals, price: priceGuideDE(totals), perRoom };
  }, [counts]);
  const empty = items.length === 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div ref={box} className="flex flex-col gap-3">
        {ROOMS.map(({ room, entries }, i) => {
          const sub = perRoom.get(room)!;
          return (
            <details key={room} open={i < 2} className="group rounded-[26px] bg-white">
              <summary className="flex min-h-[72px] cursor-pointer list-none items-center gap-3 px-5 py-3 sm:px-6 [&::-webkit-details-marker]:hidden">
                <img src={room === "Kartons" ? "/mk/boxes.webp" : roomImage(room)} alt="" width={44} height={44} className="size-11 shrink-0 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[20px] font-bold leading-6 tracking-[-0.02em]">{room}</span>
                  <span className="tabular block text-[13px] text-mk-ink2">
                    {sub.qty ? `${sub.qty} Teile · ${n(sub.vol)} m³` : `${entries.length} typische Teile`}
                  </span>
                </span>
                <ChevronDown size={20} strokeWidth={2} className="shrink-0 text-mk-ink3 transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <div className="px-5 pb-2 sm:px-6">
                {entries.map((e) => {
                  const k = key(room, e.id);
                  return (
                    <div key={k} className="flex min-h-[60px] items-center justify-between gap-3 border-t-[0.5px] border-mk-sep py-2">
                      <span className="min-w-0">
                        <span className="block font-medium leading-[19px]">{e.de}</span>
                        <span className="tabular block text-[13px] text-mk-ink2">{n(e.volumeM3, 2)} m³ je Stück</span>
                      </span>
                      <Stepper
                        label={e.de}
                        value={counts[k] ?? 0}
                        min={0}
                        max={99}
                        onChange={(v) => setCounts((c) => ({ ...c, [k]: v }))}
                      />
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 self-start lg:sticky lg:top-6">
        <ResultPanel
          className="!static"
          img="/mk/van.webp"
          label="Dein Umzugsgut"
          big={n(totals.volumeM3)}
          unit="m³"
          footer={empty ? "Zähl deine Möbel Raum für Raum, die Summe steht hier." : "Preisspanne ohne Anfahrt, Etagen, Strecke, Halteverbot und Montage."}
        >
          {!empty && (
            <>
              <ResultRow label="Teile" value={totals.itemCount} />
              <ResultRow label="Fahrzeug" value={totals.vehicleCount > 1 ? `${totals.vehicleCount} × ${VEHICLE[totals.vehicle]}` : VEHICLE[totals.vehicle]} />
              <ResultRow label="Helfer" value={totals.helpers} />
              <ResultRow label="Arbeitszeit" value={`${n(totals.crewHours)} Std.`} />
              <ResultRow label="Preisspanne" value={`${eur(price.lowEur, "de")} – ${eur(price.highEur, "de")}`} strong />
            </>
          )}
        </ResultPanel>
        {!empty && (
          <button type="button" className={pillClass("secondary") + " self-start"} onClick={() => setCounts({})}>
            Alles auf null setzen
          </button>
        )}
      </div>

      {/* phones: the running total stays in view while counting (the panel below repeats it for screen readers) */}
      <p
        aria-hidden
        className={
          "tabular fixed inset-x-3 bottom-3 z-30 flex h-14 items-center justify-between rounded-full bg-mk-ink px-5 text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-[opacity,translate] duration-200 lg:hidden " +
          (inView ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0")
        }
      >
        <span className="text-[15px] text-white/70">{empty ? "Noch nichts gezählt" : VEHICLE[totals.vehicle]}</span>
        <span className="font-display text-[22px] font-bold tracking-[-0.02em]">{n(totals.volumeM3)} m³</span>
      </p>
    </div>
  );
}
