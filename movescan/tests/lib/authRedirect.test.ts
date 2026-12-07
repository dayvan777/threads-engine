import { describe, expect, it } from "vitest";
import { safeAuthNext } from "@/lib/authRedirect";

describe("safeAuthNext", () => {
  it("allows the admin and firm areas of both locales", () => {
    for (const p of ["/de/admin", "/en/admin", "/de/firma", "/en/firma"]) expect(safeAuthNext(p)).toBe(p);
  });

  it("falls back to the German admin for anything else", () => {
    for (const p of [
      null, "", "/fr/firma", "/de/firma/../admin", "/de/firmax", "/de/firma/start", "//evil.example/de/firma",
      "https://evil.example/de/firma", "/de/firma?x=1", "/de/firma#x", "/de/firma\n",
    ]) {
      expect(safeAuthNext(p)).toBe("/de/admin");
    }
  });
});
