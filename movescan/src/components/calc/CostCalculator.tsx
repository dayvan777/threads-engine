"use client";
import { useId, useState } from "react";
import { LIMITS, moveEstimate, type Floor } from "@/domain/estimate";
import { eur } from "@/client/firm/format";
import { formatNumber } from "@/lib/i18n";
import { Switch } from "@/components/mk/ui";
import { NumberField, Row, Segmented, Stepper } from "./controls";
import { ResultPanel, ResultRow, vehicleRange } from "./ResultPanel";

const n = (v: number, d = 1) => formatNumber(v, "de", d);
const range = (a: string, b: string) => (a === b ? a : `${a}–${b}`);

function footnote(floors: number, driveHours: number) {
  const stairs = floors === 0 ? "Keine Treppen" : floors === 1 ? "1 Etage ohne Aufzug" : `${floors} Etagen ohne Aufzug`;
  const drive = driveHours > 0 ? ` · ${n(driveHours)} Std. Fahrt` : "";
  return `${stairs}${drive} · ohne Anfahrt, Halteverbot, Montage und Kartons`;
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
        footer={footnote(e.stairFloors, e.driveHours)}
      >
        <ResultRow label="Fahrzeug" value={vehicleRange(e.low.vehicle, e.high.vehicle)} />
        <ResultRow label="Helfer" value={range(String(e.low.helpers), String(e.high.helpers))} />
        <ResultRow label="Arbeitszeit" value={`${range(n(e.low.crewHours), n(e.high.crewHours))} Std.`} />
        <ResultRow label="Preisspanne" value={`${eur(e.price.lowEur, "de")} – ${eur(e.price.highEur, "de")}`} strong />
      </ResultPanel>
    </div>
  );
}
