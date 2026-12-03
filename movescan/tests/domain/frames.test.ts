import { describe, expect, it } from "vitest";
import { frameTimestamps } from "@/domain/frames";

describe("frameTimestamps", () => {
  it("samples a 10s clip every 2s", () => expect(frameTimestamps(10)).toEqual([1, 3, 5, 7, 9]));
  it("caps at 24 frames", () => {
    const t = frameTimestamps(90);
    expect(t).toHaveLength(24);
    expect(t[0]).toBeCloseTo(1.875);
    expect(t[23]).toBeCloseTo(88.125);
  });
  it("returns one frame for a 1s clip", () => expect(frameTimestamps(1)).toEqual([0.5]));
  it("returns nothing for empty or broken durations", () => {
    expect(frameTimestamps(0)).toEqual([]);
    expect(frameTimestamps(Number.NaN)).toEqual([]);
    expect(frameTimestamps(Number.POSITIVE_INFINITY)).toEqual([]);
  });
});
