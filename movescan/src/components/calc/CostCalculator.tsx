"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useId, useState } from "react";
import { LIMITS, moveEstimate, type Floor } from "@/domain/estimate";
import { eur } from "@/client/firm/format";
import { formatNumber } from "@/lib/i18n";
import { Switch, pillClass } from "@/components/mk/ui";
import { NumberField, Row, Segmented, Stepper } from "./controls";
import { PanelNotice, ResultPanel, ResultRow, vehicleRange } from "./ResultPanel";

const n = (v: number, d = 1) => formatNumber(v, "de", d);

/** Shown with every estimate: the rule of thumb is generous, a scan counts what is there. */
export const GENEROUS_NOTE = "Faustregeln rechnen eher großzügig. Ein Scan zählt, was wirklich da ist – oft weniger.";
/** Above 100 km (ESTIMATE_RULES.longDistanceKm). */
export const LONG_NOTE = "Fernumzug: Firmen rechnen ab etwa 100 km nach Kilometern, Übernachtung und Rückfahrt. Die Spanne ist nur ein grober Anhaltspunkt.";
/** Above 300 km (ESTIMATE_RULES.noPriceKm): no range at all. */
export const FAR_NOTE = "Fernumzug über 300 km: Hier nennen wir keine Preisspanne. Firmen rechnen nach Kilometern, Übernachtung und Rückfahrt. Für einen echten Festpreis braucht die Firma deine Möbelliste.";
const range = (a: string, b: string) => (a === b ? a : `${a}–${b}`);

function footnote(floors: number, driveHours: number, withPrice: boolean) {
  const stairs = floors === 0 ? "Keine Treppen" : floors === 1 ? "1 Etage ohne Aufzug" : `${floors} Etagen ohne Aufzug`;
  const drive = driveHours > 0 ? ` · ${n(driveHours)} Std. Fahrt` : "";
  return `${stairs}${drive}${withPrice ? " · Preis ohne Anfahrt, Halteverbot, Montage und Kartons" : ""}`;
}

function FloorRows({ label, value, onChange }: { label: string; value: Floor; onChange: (f: Floor) => void }) {
  return (
    <>
      <Row label={`Etage ${label}`} hint="0 = Erdgeschoss">
        <Stepper label={`Etage ${label}`} value={value.floor} min={LIMITS.floor[0]} max={LIMITS.floor[1]} onChange={(floor) => onChange({ ...value, floor })} />
      </Row>
      {value.floor > 0 && (
        <Row label={`Aufzug ${label}`}>
          <Switch label={`Aufzug ${label}`} checked={value.elevator} onChange={(elevator) => onChange({ ...value, elevator })} />
        </Row>
      )}
    </>
  );
}

/** Wohnfläche or Zimmer, floors with/without lift and distance → m³ range, crew, vehicle, price range. */
export function CostCalculator() {
  const uid = useId();
  const [basis, setBasis] = useState<"area" | "rooms">("area");
  const [area, setArea] = useState(60);
  const [rooms, setRooms] = useState(2);
  const [from, setFrom] = useState<Floor>({ floor: 3, elevator: false });
  const [to, setTo] = useState<Floor>({ floor: 1, elevator: false });
  const [km, setKm] = useState(15);

  const e = moveEstimate({ basis: basis === "area" ? { areaM2: area } : { rooms }, from, to, km });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="rounded-[26px] bg-white px-5 pb-3 pt-5 sm:px-6">
        <Segmented
          name={`${uid}-basis`}
          label="Grundlage"
          value={basis}
          options={[["area", "Wohnfläche"], ["rooms", "Zimmer"]]}
          onChange={setBasis}
        />
        <div className="mt-2">
          {basis === "area" ? (
            <Row label="Wohnfläche" hint="Ohne Keller und Balkon" htmlFor={`${uid}-area`}>
              <NumberField id={`${uid}-area`} value={area} min={LIMITS.areaM2[0]} max={LIMITS.areaM2[1]} unit="m²" onChange={setArea} />
            </Row>
          ) : (
            <Row label="Zimmer" hint="Ohne Küche, Bad und Flur">
              <Stepper label="Zimmer" value={rooms} min={LIMITS.rooms[0]} max={LIMITS.rooms[1]} onChange={setRooms} />
            </Row>
          )}
          <FloorRows label="Auszug" value={from} onChange={setFrom} />
          <FloorRows label="Einzug" value={to} onChange={setTo} />
          <Row label="Strecke" hint="Von Tür zu Tür" htmlFor={`${uid}-km`}>
            <NumberField id={`${uid}-km`} value={km} min={LIMITS.km[0]} max={LIMITS.km[1]} unit="km" onChange={setKm} />
          </Row>
        </div>
      </div>

      <ResultPanel
        img="/mk/van.webp"
        label="Umzugsgut, geschätzt"
        big={range(n(e.lowM3, 0), n(e.highM3, 0))}
        unit="m³"
        note={GENEROUS_NOTE}
        footer={footnote(e.stairFloors, e.driveHours, !!e.price)}
        after={
          e.distance === "long" ? (
            <PanelNotice>{LONG_NOTE}</PanelNotice>
          ) : e.distance === "far" ? (
            <PanelNotice
              action={
                <Link href="/de/scan" className={pillClass("primary")}>
                  Wohnung filmen
                  <ArrowRight size={16} strokeWidth={2.2} aria-hidden />
                </Link>
              }
            >
              {FAR_NOTE}
            </PanelNotice>
          ) : null
        }
      >
        <ResultRow label="Fahrzeug" value={vehicleRange(e.low.vehicle, e.high.vehicle)} />
        <ResultRow label="Helfer" value={range(String(e.low.helpers), String(e.high.helpers))} />
        <ResultRow label="Arbeitszeit" value={`${range(n(e.low.crewHours), n(e.high.crewHours))} Std.`} />
        {e.price && <ResultRow label="Preisspanne" value={`${eur(e.price.lowEur, "de")} – ${eur(e.price.highEur, "de")}`} strong />}
      </ResultPanel>
    </div>
  );
}
