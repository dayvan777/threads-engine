import "server-only";
import type { Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { Analyzer, FrameInput } from "@/server/ai/analyzer";
import type { FrameStorage } from "@/server/scans/service";

/**
 * Demo mode (MOVESCAN_DEMO=1, never in production): no Supabase, no Anthropic key.
 * Frames are PUT to our own /api/demo/frames route and kept in memory.
 */
const g = globalThis as unknown as { __msFrames?: Map<string, Buffer> };
export const demoFrames = (g.__msFrames ??= new Map<string, Buffer>());

export function demoFrameStorage(appUrl: string): FrameStorage {
  return {
    createUploadUrls: async (scanId, n) =>
      Array.from({ length: n }, (_, i) => `${appUrl}/api/demo/frames/${scanId}/${i}`),
    readFrames: async (scanId, n) => {
      const out: FrameInput[] = [];
      for (let i = 0; i < n; i++) {
        const b = demoFrames.get(`${scanId}/${i}`);
        if (!b) return null;
        out.push({ mediaType: "image/jpeg", base64: b.toString("base64") });
      }
      return out;
    },
    deleteFrames: async (scanId, n) => {
      for (let i = 0; i < n; i++) demoFrames.delete(`${scanId}/${i}`);
    },
  };
}

type Row = [roomDe: string, roomEn: string, nameDe: string, nameEn: string, cat: Item["category"], qty: number, v: number, w: number, fragile?: boolean, dis?: boolean];
const ROWS: Row[] = [
  ["Wohnzimmer", "Living room", "Sofa 3-Sitzer", "3-seat sofa", "seating", 1, 1.6, 55],
  ["Wohnzimmer", "Living room", "Couchtisch", "Coffee table", "table", 1, 0.35, 18],
  ["Wohnzimmer", "Living room", "Fernseher 55\"", "TV 55\"", "electronics", 1, 0.2, 17, true],
  ["Wohnzimmer", "Living room", "Regal Kallax 4x4", "Kallax shelf 4x4", "storage", 1, 0.9, 60, false, true],
  ["Wohnzimmer", "Living room", "Umzugskarton (Bücher)", "Moving box (books)", "box", 8, 0.06, 12],
  ["Schlafzimmer", "Bedroom", "Doppelbett 160 cm", "Double bed 160 cm", "bed", 1, 1.4, 70, false, true],
  ["Schlafzimmer", "Bedroom", "Kleiderschrank 3-türig", "Wardrobe 3-door", "storage", 1, 2.2, 95, false, true],
  ["Schlafzimmer", "Bedroom", "Nachttisch", "Bedside table", "storage", 2, 0.12, 9],
  ["Schlafzimmer", "Bedroom", "Umzugskarton (Kleidung)", "Moving box (clothes)", "box", 10, 0.06, 12],
  ["Küche", "Kitchen", "Kühlschrank", "Fridge", "appliance", 1, 0.6, 65],
  ["Küche", "Kitchen", "Esstisch", "Dining table", "table", 1, 0.8, 35, false, true],
  ["Küche", "Kitchen", "Stuhl", "Chair", "seating", 4, 0.25, 5],
  ["Küche", "Kitchen", "Umzugskarton (Geschirr)", "Moving box (dishes)", "box", 6, 0.06, 12, true],
  ["Flur", "Hallway", "Waschmaschine", "Washing machine", "appliance", 1, 0.4, 70],
  ["Flur", "Hallway", "Fahrrad", "Bicycle", "sports", 1, 0.5, 15],
];

export function demoInventory(locale: Locale): Item[] {
  return ROWS.map(([rd, re, nd, ne, category, qty, volumeM3, weightKg, fragile = false, needsDisassembly = false], i) => ({
    id: `demo-${i}`,
    room: locale === "de" ? rd : re,
    name: locale === "de" ? nd : ne,
    category, qty, volumeM3, weightKg, fragile, needsDisassembly,
  }));
}

export const demoAnalyzer: Analyzer = {
  async analyze(_frames, locale) {
    await new Promise((r) => setTimeout(r, 2500));
    return { ok: true, items: demoInventory(locale), model: "demo", costMicroUsd: 0 };
  },
};
