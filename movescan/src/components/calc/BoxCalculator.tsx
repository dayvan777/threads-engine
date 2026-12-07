"use client";
import { useState } from "react";
import { CATALOGUE } from "@/domain/catalogue";
import { ESTIMATE_RULES, LIMITS, boxEstimate } from "@/domain/estimate";
import { formatNumber } from "@/lib/i18n";
import { Row, Stepper } from "./controls";
import { ResultPanel, ResultRow } from "./ResultPanel";

const BOX = CATALOGUE.find((e) => e.id === "box")!;
const n = (v: number, d = 1) => formatNumber(v, "de", d);

/** Zimmer and Personen → number of boxes, with the rule written out using the user's own numbers. */
export function BoxCalculator() {
  const [rooms, setRooms] = useState(2);
  const [persons, setPersons] = useState(2);
  const b = boxEstimate(rooms, persons);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="self-start rounded-[26px] bg-white px-5 py-3 sm:px-6">
        <Row label="Zimmer" hint="Wohn-, Schlaf-, Arbeits- und Kinderzimmer">
          <Stepper label="Zimmer" value={rooms} min={LIMITS.rooms[0]} max={LIMITS.rooms[1]} onChange={setRooms} />
        </Row>
        <Row label="Personen" hint="Die in der Wohnung leben">
          <Stepper label="Personen" value={persons} min={LIMITS.persons[0]} max={LIMITS.persons[1]} onChange={setPersons} />
        </Row>
      </div>

      <ResultPanel img="/mk/boxes.webp" label="Du brauchst etwa" big={b.boxes} unit="Kartons">
        <ResultRow label={`${rooms} Zimmer × ${ESTIMATE_RULES.boxesPerRoom}`} value={b.fromRooms} />
        <ResultRow label={`${persons} ${persons === 1 ? "Person" : "Personen"} × ${ESTIMATE_RULES.boxesPerPerson}`} value={b.fromPersons} />
        <ResultRow label="Platz im Wagen" value={`${n(b.boxes * BOX.volumeM3)} m³`} />
        <ResultRow label="Gewicht gepackt" value={`${n(b.boxes * BOX.weightKg, 0)} kg`} />
      </ResultPanel>
    </div>
  );
}
