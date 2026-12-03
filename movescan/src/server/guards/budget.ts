import type { ScanModel } from "@/lib/config";
import type { Store } from "@/server/store/types";

/** [input, output] USD per million tokens (Anthropic first-party, 2026-11). Cache reads at 1/20 of input → listed explicitly. */
export const MODEL_PRICES_USD_PER_MTOK: Record<ScanModel, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

/** Upfront reservation per scan, released/settled to the real cost afterwards. */
export const SCAN_RESERVE_MICRO_USD: Record<ScanModel, number> = {
  "claude-opus-5-5": 400_000,
  "claude-sonnet-5-5": 200_000,
  "claude-haiku-5-5": 20_000,
};

export type TokenUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export function costMicroUsd(model: ScanModel, u: TokenUsage): number {
  const p = MODEL_PRICES_USD_PER_MTOK[model];
  // price per MTok in USD == micro-USD per token
  return Math.round(
    u.input_tokens * p.input +
      u.output_tokens * p.output +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * p.cacheWrite,
  );
}

export const utcDay = (d: Date) => d.toISOString().slice(0, 10);

export function dailyCapMicroUsd(cfg: { dailyAiBudgetEur: number; usdPerEur: number }) {
  return Math.round(cfg.dailyAiBudgetEur * cfg.usdPerEur * 1_000_000);
}

export async function reserveBudget(
  store: Store,
  model: ScanModel,
  now: Date,
  cfg: { dailyAiBudgetEur: number; usdPerEur: number },
): Promise<{ ok: boolean; reservedMicroUsd: number; day: string }> {
  const day = utcDay(now);
  const amount = SCAN_RESERVE_MICRO_USD[model];
  const ok = await store.reserveBudget(day, amount, dailyCapMicroUsd(cfg));
  return { ok, reservedMicroUsd: ok ? amount : 0, day };
}

export async function settleBudget(store: Store, day: string, reservedMicroUsd: number, actualMicroUsd: number) {
  await store.settleBudget(day, reservedMicroUsd, actualMicroUsd);
}
