import "server-only";
import table from "./data/plz-de.json";

/**
 * German PLZ centroids, used for Festpreis distance estimates. Server-side only (the table is ~400 kB).
 *
 * Data source: GeoNames postal codes for Germany (https://www.geonames.org/), taken from the conversion
 * https://github.com/zauberware/postal-codes-json-xml-csv (zipcodes.de.csv, last update 2026-11-10).
 * Licence: Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/) — attribution: "GeoNames".
 * Places that share a PLZ are averaged; coordinates rounded to 3 decimals (~100 m).
 * Regenerate: tsx scripts/build-plz-data.ts <zipcodes.de.csv>
 */
const PLZ = table as unknown as Record<string, [number, number]>;

export function plzCentroid(plz: string): { lat: number; lon: number } | null {
  if (!/^\d{5}$/.test(plz)) return null;
  const p = Object.hasOwn(PLZ, plz) ? PLZ[plz] : undefined;
  return p ? { lat: p[0], lon: p[1] } : null;
}

const EARTH_RADIUS_KM = 6371;
const ROAD_FACTOR = 1.25;
const rad = (d: number) => (d * Math.PI) / 180;

/** Estimated road distance: haversine x 1.25, rounded up to whole km. Same PLZ = 2 km. null if a PLZ is unknown. */
export function roadKm(a: string, b: string): number | null {
  const pa = plzCentroid(a);
  const pb = plzCentroid(b);
  if (!pa || !pb) return null;
  if (a === b) return 2;
  const dLat = rad(pb.lat - pa.lat);
  const dLon = rad(pb.lon - pa.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(pa.lat)) * Math.cos(rad(pb.lat)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.ceil(km * ROAD_FACTOR);
}
