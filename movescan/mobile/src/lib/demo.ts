import { sampleInventory } from "@/content/sampleInventory";
import type { Locale } from "@/domain/funFacts";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import type { Event } from "~/lib/scanMachine";

/** Screens the web demo build can open with sample data (`?demo=…`, only with EXPO_PUBLIC_DEMO=1). */
export const DEMO_KINDS = ["progress", "result", "edit", "queued", "failed"] as const;
export type DemoKind = (typeof DEMO_KINDS)[number];

export function demoKind(url: string | null): DemoKind | null {
  const m = url?.match(/[?&]demo=([a-z]+)/);
  return m && (DEMO_KINDS as readonly string[]).includes(m[1]!) ? (m[1] as DemoKind) : null;
}

const scan = { scanId: "00000000-0000-4000-8000-000000000001", editToken: "demo", shareSlug: "demo" };

/** The event that puts the store where a demo screen starts: the web's sample flat with real totals. */
export function demoEvent(kind: DemoKind, locale: Locale): Event {
  switch (kind) {
    case "progress": return { t: "analyzing", scan };
    case "queued": return { t: "queued", scan };
    case "failed": return { t: "failed", code: "no_items", scan };
    case "result":
    case "edit": {
      const items = sampleInventory(locale);
      const totals = computeTotals(items);
      return { t: "done", scan, result: { status: "done", items, totals, priceGuide: priceGuideDE(totals) } };
    }
  }
}
