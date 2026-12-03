import { describe, expect, it } from "vitest";
import { funFacts } from "@/domain/funFacts";
import { computeTotals } from "@/domain/totals";
import { FIXTURE } from "../fixtures";

describe("funFacts", () => {
  it("names the heaviest item and van share", () => {
    const f = funFacts(FIXTURE, computeTotals(FIXTURE), "de");
    expect(f[0]).toContain("Kleiderschrank");
    expect(f[0]).toContain("80 kg");
    expect(f[1]).toContain("28 %");
  });
  it("speaks English", () => {
    const f = funFacts(FIXTURE, computeTotals(FIXTURE), "en");
    expect(f[0]).toMatch(/heaviest/i);
  });
  it("is empty for an empty list", () => expect(funFacts([], computeTotals([]), "de")).toEqual([]));
});
