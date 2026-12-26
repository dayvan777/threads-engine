const bytes = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Напівпрозорий колір, зведений до суцільного на тлі `on`: віджет приймає лише #RRGGBB. */
export function flatten(color: string, on: string): string {
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(color);
  if (!rgba) return color;
  const alpha = Number(rgba[4]);
  const mixed = bytes(on).map((under, i) => Math.round(Number(rgba[i + 1]) * alpha + under * (1 - alpha)));
  return `#${mixed.map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
