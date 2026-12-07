import { describe, expect, test } from "vitest";
import { CALCULATORS, CALC_ORDER, VOLUME_ROOMS } from "@/content/calculators";
import { CATALOGUE } from "@/domain/catalogue";
import sitemap from "@/app/sitemap";

describe("calculator pages", () => {
  const pages = CALC_ORDER.map((s) => CALCULATORS[s]);
  test("each has a unique title, description and H1", () => {
    for (const k of ["title", "description", "h1"] as const) expect(new Set(pages.map((p) => p[k])).size).toBe(pages.length);
  });
  test("titles and descriptions fit search result snippets", () => {
    for (const p of pages) {
      expect(p.title.length).toBeLessThanOrEqual(70);
      expect(p.description.length).toBeLessThanOrEqual(170);
    }
  });
  test("3 to 5 FAQ entries each", () => {
    for (const p of pages) {
      expect(p.faq.length).toBeGreaterThanOrEqual(3);
      expect(p.faq.length).toBeLessThanOrEqual(5);
    }
  });
  test("every room item of the m³ calculator exists in the catalogue", () => {
    const ids = new Set(CATALOGUE.map((e) => e.id));
    for (const r of VOLUME_ROOMS) for (const id of r.ids) expect(ids.has(id), id).toBe(true);
  });
  test("the sitemap lists the calculators and the firm page", () => {
    const urls = sitemap().map((e) => e.url);
    for (const s of CALC_ORDER) expect(urls.some((u) => u.endsWith(`/de/${s}`))).toBe(true);
    expect(urls.some((u) => u.endsWith("/de/fuer-umzugsfirmen"))).toBe(true);
    expect(urls.some((u) => u.includes("/firma"))).toBe(false);
  });
});
