import type { Dict } from "@/lib/i18n";

export type StartField = "name" | "legalName" | "city" | "depotPlz" | "serviceRadiusKm";

/** Client-side check of the onboarding form (the server validates again, incl. whether the PLZ exists). */
export function validateStart(v: Record<StartField, string>, t: Dict["firma"]["start"]): Partial<Record<StartField, string>> {
  const e: Partial<Record<StartField, string>> = {};
  for (const k of ["name", "legalName", "city"] as const) if (v[k].trim().length < 2) e[k] = t.errors.name;
  if (!/^\d{5}$/.test(v.depotPlz.trim())) e.depotPlz = t.errors.plz;
  const r = Number(v.serviceRadiusKm.trim());
  if (!v.serviceRadiusKm.trim() || !Number.isInteger(r) || r < 5 || r > 150) e.serviceRadiusKm = t.errors.radius;
  return e;
}
