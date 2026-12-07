import { describe, expect, test } from "vitest";
import { CALCULATORS, CALC_ORDER } from "@/content/calculators";
import { VOLUME_ROOMS } from "@/content/volumeRooms";
import { CATALOGUE } from "@/domain/catalogue";
import sitemap from "@/app/sitemap";
import { siteBase } from "@/lib/siteBase";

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

describe("siteBase", () => {
  test("uses NEXT_PUBLIC_APP_URL without a trailing slash", () => {
    expect(siteBase({ NEXT_PUBLIC_APP_URL: "https://example.org/", VERCEL_ENV: "production" })).toBe("https://example.org");
  });
  test("a production build without it fails instead of publishing localhost", () => {
    expect(() => siteBase({ VERCEL_ENV: "production", VERCEL_URL: "x.vercel.app" })).toThrow(/NEXT_PUBLIC_APP_URL/);
  });
  test("previews use the deployment URL, local builds localhost", () => {
    expect(siteBase({ VERCEL_ENV: "preview", VERCEL_URL: "x.vercel.app" })).toBe("https://x.vercel.app");
    expect(siteBase({})).toBe("http://localhost:3000");
  });
});
