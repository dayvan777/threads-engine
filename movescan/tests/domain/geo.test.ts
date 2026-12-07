import { describe, expect, it } from "vitest";
import { plzCentroid, roadKm } from "@/domain/geo";

describe("plzCentroid", () => {
  it("returns lat/lon for known 5-digit PLZ", () => {
    const c = plzCentroid("10115");
    expect(c).not.toBeNull();
    expect(c!.lat).toBeGreaterThan(52.4);
    expect(c!.lat).toBeLessThan(52.6);
    expect(c!.lon).toBeGreaterThan(13.2);
    expect(c!.lon).toBeLessThan(13.6);
  });
  it("returns null for unknown or malformed input", () => {
    expect(plzCentroid("00000")).toBeNull();
    expect(plzCentroid("1011")).toBeNull();
    expect(plzCentroid("abcde")).toBeNull();
    expect(plzCentroid("")).toBeNull();
  });
});

describe("roadKm", () => {
  it("Berlin Mitte to Neukölln is a plausible city distance", () => {
    const d = roadKm("10115", "12043")!;
    expect(d).toBeGreaterThanOrEqual(5);
    expect(d).toBeLessThanOrEqual(15);
  });
  it("Berlin to Hamburg is 300-380 km", () => {
    const d = roadKm("10115", "20095")!;
    expect(d).toBeGreaterThanOrEqual(300);
    expect(d).toBeLessThanOrEqual(380);
    expect(Number.isInteger(d)).toBe(true);
  });
  it("same PLZ is 2 km, symmetric", () => {
    expect(roadKm("10115", "10115")).toBe(2);
    expect(roadKm("10115", "20095")).toBe(roadKm("20095", "10115"));
  });
  it("unknown PLZ gives null", () => {
    expect(roadKm("10115", "00000")).toBeNull();
    expect(roadKm("99999x", "10115")).toBeNull();
  });
});
