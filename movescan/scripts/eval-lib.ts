import { computeTotals } from "../src/domain/totals";
import type { AnalyzeResult } from "../src/server/ai/analyzer";

export type Truth = { itemCount: number; volumeM3: number };
export type CaseRun = { model: string; caseId: string; truth: Truth; result: AnalyzeResult; ms: number };

export type ModelSummary = {
  model: string;
  cases: number;
  failed: number;
  itemMae: number;
  volumeMape: number;
  meanCostUsd: number;
  p50Ms: number;
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)]! : NaN;
};

export function summarize(runs: CaseRun[]): ModelSummary[] {
  const byModel = new Map<string, CaseRun[]>();
  for (const r of runs) byModel.set(r.model, [...(byModel.get(r.model) ?? []), r]);
  return [...byModel.entries()].map(([model, rs]) => {
    const ok = rs.flatMap((r) => (r.result.ok ? [{ r, t: computeTotals(r.result.items) }] : []));
    return {
      model,
      cases: rs.length,
      failed: rs.length - ok.length,
      itemMae: mean(ok.map(({ r, t }) => Math.abs(t.itemCount - r.truth.itemCount))),
      volumeMape: mean(ok.map(({ r, t }) => Math.abs(t.volumeM3 - r.truth.volumeM3) / r.truth.volumeM3)),
      meanCostUsd: mean(rs.map((r) => r.result.costMicroUsd / 1e6)),
      p50Ms: median(rs.map((r) => r.ms)),
    };
  });
}

export function formatTable(rows: ModelSummary[]): string {
  const head = ["model", "cases", "failed", "item MAE", "volume err", "cost/scan", "p50"];
  const body = rows.map((r) => [
    r.model,
    String(r.cases),
    String(r.failed),
    r.itemMae.toFixed(1),
    `${(r.volumeMape * 100).toFixed(0)} %`,
    `$${r.meanCostUsd.toFixed(3)}`,
    `${(r.p50Ms / 1000).toFixed(1)} s`,
  ]);
  const w = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i]!.length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(w[i]!)).join("  ");
  return [line(head), line(w.map((n) => "-".repeat(n))), ...body.map(line)].join("\n");
}
