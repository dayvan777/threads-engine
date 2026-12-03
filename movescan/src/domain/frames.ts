/** Centre timestamps of n equal segments, n = min(max, max(1, floor(duration / interval))). */
export function frameTimestamps(
  durationSec: number,
  opts: { intervalSec?: number; max?: number } = {},
): number[] {
  const interval = opts.intervalSec ?? 2;
  const max = opts.max ?? 24;
  if (!Number.isFinite(durationSec) || durationSec <= 0) return [];
  const n = Math.min(max, Math.max(1, Math.floor(durationSec / interval)));
  const seg = durationSec / n;
  return Array.from({ length: n }, (_, i) => i * seg + seg / 2);
}
