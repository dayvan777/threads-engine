import { describe, expect, it } from "vitest";
import { createConsentGrants } from "./consentGrant";

describe("createConsentGrants", () => {
  it("is a no-op without a grant", () => {
    expect(createConsentGrants().take("photos")).toBe(false);
  });
  it("is one-shot: a grant is consumed by the first take", () => {
    const g = createConsentGrants();
    g.grant("photos");
    expect(g.take("photos")).toBe(true);
    expect(g.take("photos")).toBe(false);
  });
  it("clear drops a pending grant", () => {
    const g = createConsentGrants();
    g.grant("photos");
    g.clear();
    expect(g.take("photos")).toBe(false);
  });
});
