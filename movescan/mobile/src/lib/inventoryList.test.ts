import type { Item } from "@/domain/inventory";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals } from "@/domain/totals";
import { getDictionary } from "@/lib/i18n";
import { escapeHtml, inventoryListModel, inventoryPdfHtml, pdfFontCss } from "~/lib/inventoryList";

const t = getDictionary("de");
const items = sampleInventory("de");
const totals = computeTotals(items);

test("rooms in the order they were filmed, rows with their totals and notes", () => {
  const m = inventoryListModel(items, totals);
  expect(m.rooms.map((r) => r.room)).toEqual(["Wohnzimmer", "Schlafzimmer", "Küche", "Flur"]);
  const kitchen = m.rooms[2]!;
  expect(kitchen.rows.find((r) => r.name === "Stuhl")).toEqual({ name: "Stuhl", qty: 4, volumeM3: 1, weightKg: 20, fragile: false, disassembly: false });
  expect(kitchen.rows.find((r) => r.name === "Esstisch")).toMatchObject({ disassembly: true });
  expect(kitchen.count).toBe(12);
  expect(kitchen.volumeM3).toBeCloseTo(2.76, 5);
});

test("room subtotals add up to the scan's totals", () => {
  const m = inventoryListModel(items, totals);
  const vol = m.rooms.reduce((s, r) => s + r.volumeM3, 0);
  expect(Math.round(vol * 10) / 10).toBe(totals.volumeM3);
  expect(Math.round(m.rooms.reduce((s, r) => s + r.weightKg, 0))).toBe(totals.weightKg);
  expect(m.rooms.reduce((s, r) => s + r.count, 0)).toBe(totals.itemCount);
  expect(m.total).toEqual({ volumeM3: totals.volumeM3, weightKg: totals.weightKg, count: totals.itemCount });
});

test("escapeHtml escapes markup characters", () => {
  expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe("&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;");
});

test("the PDF HTML escapes names and rooms and prints the totals", () => {
  const evil: Item[] = [
    { id: "1", room: "Küche <script>", name: `Regal "Billy" <img src=x onerror=alert(1)>`, category: "storage", qty: 2, volumeM3: 0.5, weightKg: 20, fragile: true, needsDisassembly: false },
  ];
  const html = inventoryPdfHtml(inventoryListModel(evil, computeTotals(evil)), t, "de", { host: "movescan.de", date: new Date(2026, 11, 5) });
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<img");
  expect(html).toContain("Regal &quot;Billy&quot; &lt;img src=x onerror=alert(1)&gt;");
  expect(html).toContain("Küche &lt;script&gt;");
  expect(html).toContain(t.app.share.pdf.fragile);
  expect(html).toContain("movescan.de");
  expect(html).toContain("05.12.2026");
});

test("the PDF HTML has one section per room and the grand total", () => {
  const html = inventoryPdfHtml(inventoryListModel(items, totals), t, "de", { host: null, date: new Date(2026, 11, 5) });
  expect(html.match(/<section/g)).toHaveLength(4);
  expect(html).toContain("11,6 m³");
  expect(html).toContain("802 kg");
  expect(html).toContain(t.app.share.pdf.title);
  expect(html).not.toContain("null");
  expect(html).not.toContain("undefined");
});

test("the PDF makes no network requests: no web font links, no URLs at all", () => {
  const html = inventoryPdfHtml(inventoryListModel(items, totals), t, "de", { host: "movescan.de", date: new Date(2026, 11, 5) });
  expect(html).not.toMatch(/https?:/);
  expect(html).not.toContain("<link");
  expect(html).not.toContain("@import");
});

test("embedded fonts become data-URI @font-face rules inside the HTML", () => {
  const css = pdfFontCss([
    { family: "Funnel Sans", weight: 400, base64: "AAEC" },
    { family: "Funnel Display", weight: 600, base64: "AQID" },
  ]);
  expect(css).toContain('@font-face { font-family: "Funnel Sans"; font-weight: 400; src: url(data:font/ttf;base64,AAEC) format("truetype"); }');
  expect(css).toContain('font-family: "Funnel Display"; font-weight: 600;');
  expect(pdfFontCss([])).toBe("");
  const html = inventoryPdfHtml(inventoryListModel(items, totals), t, "de", { host: null, date: new Date(2026, 11, 5), fontCss: css });
  expect(html).toContain("data:font/ttf;base64,AAEC");
  expect(html).not.toMatch(/https?:/);
});
