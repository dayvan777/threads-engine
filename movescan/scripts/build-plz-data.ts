/**
 * Builds src/domain/data/plz-de.json (plz -> [lat, lon], 3 decimals) from the GeoNames German postal-code
 * CSV (zauberware/postal-codes-json-xml-csv, zipcodes.de.csv; GeoNames data, CC BY 4.0).
 * Several places per PLZ are averaged.
 *
 * Usage: tsx scripts/build-plz-data.ts <path/to/zipcodes.de.csv>
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Minimal RFC 4180 line splitter (quoted fields, doubled quotes). */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export function buildPlzTable(csv: string): Record<string, [number, number]> {
  const [head, ...rows] = csv.trim().split(/\r?\n/);
  const cols = splitCsvLine(head!);
  const iZip = cols.indexOf("zipcode");
  const iLat = cols.indexOf("latitude");
  const iLon = cols.indexOf("longitude");
  if (iZip < 0 || iLat < 0 || iLon < 0) throw new Error("unexpected CSV header");
  const acc = new Map<string, { lat: number; lon: number; n: number }>();
  for (const row of rows) {
    const f = splitCsvLine(row);
    const plz = f[iZip]!;
    const lat = Number(f[iLat]);
    const lon = Number(f[iLon]);
    if (!/^\d{5}$/.test(plz) || !(lat > 47 && lat < 55.5) || !(lon > 5.5 && lon < 15.5)) continue;
    const a = acc.get(plz) ?? { lat: 0, lon: 0, n: 0 };
    a.lat += lat; a.lon += lon; a.n += 1;
    acc.set(plz, a);
  }
  const out: Record<string, [number, number]> = {};
  for (const plz of [...acc.keys()].sort()) {
    const a = acc.get(plz)!;
    out[plz] = [Math.round((a.lat / a.n) * 1000) / 1000, Math.round((a.lon / a.n) * 1000) / 1000];
  }
  return out;
}

if (process.argv[1] && path.basename(process.argv[1]) === "build-plz-data.ts") {
  const input = process.argv[2];
  if (!input) throw new Error("usage: tsx scripts/build-plz-data.ts <zipcodes.de.csv>");
  const table = buildPlzTable(readFileSync(input, "utf8"));
  const target = path.resolve(__dirname, "../src/domain/data/plz-de.json");
  writeFileSync(target, JSON.stringify(table) + "\n");
  console.log(`wrote ${Object.keys(table).length} PLZ to ${target}`);
}
