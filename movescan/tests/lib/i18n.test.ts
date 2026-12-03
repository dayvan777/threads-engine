import { describe, expect, it } from "vitest";
import { detectLocale, getDictionary, fmt } from "@/lib/i18n";

describe("detectLocale", () => {
  it("en-US → en", () => expect(detectLocale("en-US,en;q=0.9")).toBe("en"));
  it("fr-FR → de (default)", () => expect(detectLocale("fr-FR")).toBe("de"));
  it("null → de", () => expect(detectLocale(null)).toBe("de"));
  it("cookie wins", () => expect(detectLocale("de", "en")).toBe("en"));
  it("ignores a junk cookie", () => expect(detectLocale("en", "xx")).toBe("en"));
  it("picks the highest-q supported language", () => expect(detectLocale("fr;q=1, de;q=0.5, en;q=0.8")).toBe("en"));
});

describe("dictionaries", () => {
  it("en has exactly the keys of de", () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v).map((s) => `${k}.${s}`) : [k]));
    expect(keys(getDictionary("en")).sort()).toEqual(keys(getDictionary("de")).sort());
  });
  it("fmt fills placeholders", () => expect(fmt("{a} von {b}", { a: 1, b: 3 })).toBe("1 von 3"));
});
