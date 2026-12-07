import type { Locale } from "@/domain/funFacts";

/**
 * Third-party data Movescan uses, with the attribution its licence asks for.
 * Shown on the imprint (with links) and in the privacy policy (plain text).
 */
export const DATA_SOURCES: Record<Locale, { h: string; lines: { label: string; source: string; url: string; licence: string; licenceUrl: string; note: string }[] }> = {
  de: {
    h: "Datenquellen",
    lines: [
      {
        label: "Postleitzahl-Koordinaten",
        source: "GeoNames (geonames.org)",
        url: "https://www.geonames.org/",
        licence: "CC BY 4.0",
        licenceUrl: "https://creativecommons.org/licenses/by/4.0/deed.de",
        note: "Für die Entfernungsschätzung zwischen Postleitzahlen. Orte mit gleicher PLZ gemittelt, Koordinaten gerundet.",
      },
    ],
  },
  en: {
    h: "Data sources",
    lines: [
      {
        label: "Postcode coordinates",
        source: "GeoNames (geonames.org)",
        url: "https://www.geonames.org/",
        licence: "CC BY 4.0",
        licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
        note: "Used to estimate distances between German postcodes. Places sharing a postcode are averaged, coordinates rounded.",
      },
    ],
  },
};

/** "Postleitzahl-Koordinaten: GeoNames (geonames.org), CC BY 4.0" */
export const sourceLine = (l: { label: string; source: string; licence: string }) => `${l.label}: ${l.source}, ${l.licence}`;
