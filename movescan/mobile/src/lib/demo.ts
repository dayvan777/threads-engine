import type { Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { exampleResult } from "~/lib/example";
import type { Event } from "~/lib/scanMachine";

/** Screens the web demo build can open with sample data (`?demo=…`, only with EXPO_PUBLIC_DEMO=1). */
export const DEMO_KINDS = ["capture", "progress", "uploading", "result", "big", "edit", "queued", "failed", "waiting", "offers", "booked"] as const;
export type DemoKind = (typeof DEMO_KINDS)[number];

/** Demo screens that start with a Festpreis request already sent. */
export const isFestpreisDemo = (k: DemoKind | null): k is "waiting" | "offers" | "booked" => k === "waiting" || k === "offers" || k === "booked";

export function demoKind(url: string | null): DemoKind | null {
  const m = url?.match(/[?&]demo=([a-z]+)/);
  return m && (DEMO_KINDS as readonly string[]).includes(m[1]!) ? (m[1] as DemoKind) : null;
}

const scan = { scanId: "00000000-0000-4000-8000-000000000001", editToken: "demo", shareSlug: "demo" };

/** A study added to the sample flat, so the "big" demo needs more than a van. */
type Row = [nameDe: string, nameEn: string, cat: Item["category"], qty: number, v: number, w: number, dis?: boolean];
const STUDY: Row[] = [
  ["Schreibtisch", "Desk", "table", 1, 1, 40, true],
  ["Bücherregal", "Bookcase", "storage", 2, 0.9, 45, true],
  ["Schrank 2-türig", "Cupboard 2-door", "storage", 1, 2, 80, true],
  ["Umzugskarton (Bücher)", "Moving box (books)", "box", 20, 0.06, 12],
];

function bigFlat(locale: Locale): Item[] {
  const room = locale === "de" ? "Arbeitszimmer" : "Study";
  const study = STUDY.map(([nd, ne, category, qty, volumeM3, weightKg, dis = false], i): Item => ({
    id: `demo-study-${i}`, room, name: locale === "de" ? nd : ne, category, qty, volumeM3, weightKg, fragile: false, needsDisassembly: dis,
  }));
  return [...exampleResult(locale).items, ...study];
}

/** The event that puts the store where a demo screen starts: the web's sample flat with real totals. */
export function demoEvent(kind: DemoKind, locale: Locale): Event {
  switch (kind) {
    case "capture": return { t: "accept" };
    case "progress": return { t: "analyzing", scan };
    case "uploading": return { t: "uploading", done: 5, total: 24 };
    case "queued": return { t: "queued", scan };
    case "failed": return { t: "failed", code: "no_items", scan };
    case "result":
    case "edit":
    // The Festpreis states start from the sample result; the demo market adds the request (lib/demoMarket.ts).
    case "waiting":
    case "offers":
    case "booked": return { t: "done", scan, result: { status: "done", ...exampleResult(locale) } };
    case "big": {
      const items = bigFlat(locale);
      const totals = computeTotals(items);
      return { t: "done", scan, result: { status: "done", items, totals, priceGuide: priceGuideDE(totals) } };
    }
  }
}

const ROOMS = { de: ["Flur", "Wohnzimmer", "Küche", "Schlafzimmer"], en: ["Hallway", "Living room", "Kitchen", "Bedroom"] } as const;

/** Which room each of the nine demo stills (src/demo/stills/f1–f9) shows. */
const STILL_ROOM = [0, 0, 1, 1, 1, 2, 2, 3, 3] as const;

/** The room each demo frame was "tagged" with: the room of its still (the stills cycle). */
export function demoFrameRooms(locale: Locale, count: number): string[] {
  return Array.from({ length: count }, (_, i) => ROOMS[locale][STILL_ROOM[i % STILL_ROOM.length]!]);
}
