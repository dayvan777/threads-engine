import { computeTotals, priceGuideDE } from "@/domain/totals";
import { sampleInventory } from "@/content/sampleInventory";
import { demoKind, demoEvent } from "~/lib/demo";

test("demoKind reads ?demo= from a URL and ignores unknown values", () => {
  expect(demoKind("http://localhost:8081/scan/result?demo=result")).toBe("result");
  expect(demoKind("movescan://scan/progress?x=1&demo=queued")).toBe("queued");
  expect(demoKind("http://localhost/?demo=nope")).toBeNull();
  expect(demoKind(null)).toBeNull();
});

test("result and edit seed the web's sample inventory with real totals and the DE price guide", () => {
  const s = demoEvent("result", "de");
  expect(s.t).toBe("done");
  if (s.t !== "done") return;
  const items = sampleInventory("de");
  expect(s.result.items).toEqual(items);
  expect(s.result.totals).toEqual(computeTotals(items));
  expect(s.result.priceGuide).toEqual(priceGuideDE(computeTotals(items)));
  expect(demoEvent("edit", "en").t).toBe("done");
});

test("progress, queued and failed seed the matching states", () => {
  expect(demoEvent("progress", "de").t).toBe("analyzing");
  expect(demoEvent("queued", "de").t).toBe("queued");
  expect(demoEvent("failed", "de")).toMatchObject({ t: "failed", code: "no_items" });
});

test("the demo scan id is a UUID, as the waitlist form requires", () => {
  const s = demoEvent("result", "de");
  expect(s.t === "done" && s.scan.scanId).toMatch(/^[0-9a-f-]{36}$/);
});

test("uploading seeds a running upload; big seeds a flat that needs a truck", () => {
  expect(demoEvent("uploading", "de")).toEqual({ t: "uploading", done: 9, total: 24 });
  expect(demoKind("http://x/scan/result?demo=big")).toBe("big");
  const big = demoEvent("big", "de");
  expect(big.t).toBe("done");
  if (big.t !== "done") return;
  expect(big.result.totals.volumeM3).toBeGreaterThan(16);
  expect(big.result.totals.vehicle).toBe("truck_7_5t");
  expect(big.result.totals).toEqual(computeTotals(big.result.items));
  expect(big.result.priceGuide).toEqual(priceGuideDE(big.result.totals));
  expect(new Set(big.result.items.map((i) => i.id)).size).toBe(big.result.items.length);
});
