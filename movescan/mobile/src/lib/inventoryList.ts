import type { Item, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { groupByRoom } from "@/domain/rooms";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";

export type ListRow = { name: string; qty: number; volumeM3: number; weightKg: number; fragile: boolean; disassembly: boolean };
export type ListRoom = { room: string; rows: ListRow[]; volumeM3: number; weightKg: number; count: number };
export type InventoryListModel = {
  rooms: ListRoom[];
  total: { volumeM3: number; weightKg: number; count: number };
  totals: Totals;
};

/**
 * The Umzugsgutliste: rooms in the order they were filmed, each row with its quantity and its m³ and kg for
 * that quantity, room subtotals, and the scan's totals (computed with the same sums, so they match).
 */
export function inventoryListModel(items: Item[], totals: Totals): InventoryListModel {
  const rooms = groupByRoom(items).map(([room, list]): ListRoom => {
    const rows = list.map((it) => ({
      name: it.name,
      qty: it.qty,
      volumeM3: it.qty * it.volumeM3,
      weightKg: it.qty * it.weightKg,
      fragile: it.fragile,
      disassembly: it.needsDisassembly,
    }));
    return {
      room,
      rows,
      volumeM3: rows.reduce((s, r) => s + r.volumeM3, 0),
      weightKg: rows.reduce((s, r) => s + r.weightKg, 0),
      count: rows.reduce((s, r) => s + r.qty, 0),
    };
  });
  return { rooms, total: { volumeM3: totals.volumeM3, weightKg: totals.weightKg, count: totals.itemCount }, totals };
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]!);

/** The vehicle as the result names it, with the count when several trucks are needed. */
export function vehicleName(t: Dict, totals: Pick<Totals, "vehicle" | "vehicleCount">): string {
  const name = t.result.vehicles[totals.vehicle];
  return totals.vehicleCount > 1 ? fmt(t.app.result.vehicleCount, { n: totals.vehicleCount, vehicle: name }) : name;
}

export function rowNotes(row: Pick<ListRow, "fragile" | "disassembly">, t: Dict): string[] {
  const p = t.app.share.pdf;
  return [...(row.fragile ? [p.fragile] : []), ...(row.disassembly ? [p.disassembly] : [])];
}

export type PdfFont = { family: string; weight: number; base64: string };

/**
 * @font-face rules with the font files inlined as data URIs. The PDF never loads anything from the network (no
 * web-font CDN, which would send the user's IP to a third party); without fonts it falls back to the system sans.
 */
export function pdfFontCss(fonts: PdfFont[]): string {
  return fonts
    .map((f) => `@font-face { font-family: "${f.family}"; font-weight: ${f.weight}; src: url(data:font/ttf;base64,${f.base64}) format("truetype"); }`)
    .join("\n");
}

/**
 * A4 HTML for expo-print: light, printable, totals above the rows (what a removal firm reads first), then one
 * table per room with its subtotal. Every name and room is escaped; nothing from the scan becomes markup.
 */
export function inventoryPdfHtml(m: InventoryListModel, t: Dict, locale: Locale, opts: { host: string | null; date: Date; fontCss?: string }): string {
  const p = t.app.share.pdf;
  const m3 = (n: number, d = 2) => formatNumber(n, locale, d);
  const kg = (n: number) => formatNumber(n, locale, 0);
  const date = new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).format(opts.date);
  const head = `<tr><th class="name">${escapeHtml(p.item)}</th><th>${escapeHtml(p.qty)}</th><th>${escapeHtml(p.volume)}</th><th>${escapeHtml(p.weight)}</th><th class="note">${escapeHtml(p.notes)}</th></tr>`;
  const sections = m.rooms
    .map((r) => {
      const rows = r.rows
        .map((row) => `<tr><td class="name">${escapeHtml(row.name)}</td><td>${row.qty}</td><td>${m3(row.volumeM3)}</td><td>${kg(row.weightKg)}</td><td class="note">${escapeHtml(rowNotes(row, t).join(", "))}</td></tr>`)
        .join("");
      const sub = `<tr class="sub"><td class="name">${escapeHtml(p.subtotal)}</td><td>${r.count}</td><td>${m3(r.volumeM3)}</td><td>${kg(r.weightKg)}</td><td class="note"></td></tr>`;
      return `<section><h2>${escapeHtml(r.room)}</h2><table>${head}${rows}${sub}</table></section>`;
    })
    .join("");
  const summary = fmt(p.summary, { v: formatNumber(m.total.volumeM3, locale), kg: kg(m.total.weightKg), n: m.total.count });
  const footer = [escapeHtml(fmt(p.made, { date })), ...(opts.host ? [escapeHtml(opts.host)] : [])].join(" · ");
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<style>
${opts.fontCss ?? ""}
@page { size: A4; margin: 16mm 14mm; }
body { font-family: "Funnel Sans", -apple-system, "Helvetica Neue", Arial, sans-serif; color: #15120f; font-size: 10.5pt; margin: 0; }
h1 { font-family: "Funnel Display", -apple-system, sans-serif; font-weight: 600; font-size: 22pt; margin: 0; letter-spacing: -0.02em; }
.summary { margin-top: 6pt; font-size: 13pt; font-weight: 500; }
.vehicle { margin-top: 2pt; color: #6b5f53; }
section { margin-top: 16pt; break-inside: avoid-page; }
h2 { font-family: "Funnel Display", -apple-system, sans-serif; font-weight: 600; font-size: 13pt; margin: 0 0 4pt; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th { font-weight: 500; color: #6b5f53; text-align: right; padding: 3pt 0 3pt 8pt; border-bottom: 1px solid #ddd3c5; }
td { text-align: right; padding: 3pt 0 3pt 8pt; border-bottom: 1px solid #ebe4da; }
.name { text-align: left; padding-left: 0; }
.note { text-align: left; color: #6b5f53; width: 22%; }
th:nth-child(2), th:nth-child(3), th:nth-child(4) { width: 10%; }
.sub td { font-weight: 500; border-bottom: none; }
.total { margin-top: 18pt; padding-top: 8pt; border-top: 1.5px solid #15120f; display: flex; justify-content: space-between; font-weight: 500; font-size: 12pt; }
.foot { margin-top: 20pt; color: #6b5f53; font-size: 9pt; }
</style></head><body>
<h1>${escapeHtml(p.title)}</h1>
<div class="summary">${escapeHtml(summary)}</div>
<div class="vehicle">${escapeHtml(fmt(p.vehicle, { vehicle: vehicleName(t, m.totals) }))}</div>
${sections}
<div class="total"><span>${escapeHtml(p.total)}</span><span>${escapeHtml(summary)}</span></div>
<div class="foot">${escapeHtml(p.note)}<br>${footer}</div>
</body></html>`;
}
