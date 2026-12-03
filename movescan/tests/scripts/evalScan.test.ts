import { describe, expect, it } from "vitest";
import { formatTable, summarize, type CaseRun } from "../../scripts/eval-lib";

const items = (n: number, vol: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: String(i), room: "R", name: "x", category: "other" as const, qty: 1,
    volumeM3: vol / n, weightKg: 1, fragile: false, needsDisassembly: false,
  }));

describe("eval summary", () => {
  it("truth 10/5.0, predicted 12/4.0 → item MAE 2, volume error 20 %", () => {
    const runs: CaseRun[] = ["a", "b"].map((caseId, i) => ({
      model: "fake", caseId, truth: { itemCount: 10, volumeM3: 5 }, ms: 1000 * (i + 1),
      result: { ok: true, items: items(12, 4), model: "fake", costMicroUsd: 100_000 },
    }));
    const [s] = summarize(runs);
    expect(s).toMatchObject({ cases: 2, failed: 0, itemMae: 2, meanCostUsd: 0.1, p50Ms: 1000 });
    expect(s!.volumeMape).toBeCloseTo(0.2, 5);
    expect(formatTable([s!])).toContain("20 %");
  });
});
