import { describe, expect, it } from "vitest";
import { clearUncertain, InventorySchema, ItemFieldsSchema, ItemSchema } from "@/domain/inventory";
import { item } from "../fixtures";

const base = item({ name: "Sofa", category: "seating", qty: 1, volumeM3: 1.5, weightKg: 50 });

describe("uncertain flag", () => {
  it("is optional and preserved by the schemas", () => {
    expect(ItemSchema.parse(base)).not.toHaveProperty("uncertain");
    expect(ItemSchema.parse({ ...base, uncertain: true }).uncertain).toBe(true);
    expect(InventorySchema.parse([{ ...base, uncertain: false }])[0]!.uncertain).toBe(false);
    expect(ItemFieldsSchema.parse({ ...base, uncertain: true }).uncertain).toBe(true);
  });
  it("rejects a non-boolean value", () => {
    expect(ItemSchema.safeParse({ ...base, uncertain: "yes" }).success).toBe(false);
  });
});

describe("clearUncertain", () => {
  it("drops the flag from an item without touching the rest", () => {
    const out = clearUncertain({ ...base, uncertain: true, qty: 3 });
    expect(out).not.toHaveProperty("uncertain");
    expect(out).toEqual({ ...base, qty: 3 });
  });
  it("leaves an item without the flag equal", () => {
    expect(clearUncertain(base)).toEqual(base);
  });
  it("does not mutate its input", () => {
    const input = { ...base, uncertain: true };
    clearUncertain(input);
    expect(input.uncertain).toBe(true);
  });
});
