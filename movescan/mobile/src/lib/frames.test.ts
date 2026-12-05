import { describe, expect, it } from "vitest";
import { MAX_PHOTOS, planVideoFrames, scaledSize } from "./frames";

describe("planVideoFrames", () => {
  it("returns a single centre timestamp in ms for short clips", () => {
    expect(planVideoFrames(1.5)).toEqual([750]);
  });
  it("caps at 24 frames", () => {
    expect(planVideoFrames(60)).toHaveLength(24);
  });
  it("returns integers", () => {
    expect(planVideoFrames(7).every(Number.isInteger)).toBe(true);
  });
  it("returns nothing for zero, negative or invalid durations", () => {
    expect(planVideoFrames(0)).toEqual([]);
    expect(planVideoFrames(-3)).toEqual([]);
    expect(planVideoFrames(Number.NaN)).toEqual([]);
  });
});

describe("scaledSize", () => {
  it("shrinks the longest side to 1024", () => {
    expect(scaledSize(4032, 3024)).toEqual({ w: 1024, h: 768 });
    expect(scaledSize(3024, 4032)).toEqual({ w: 768, h: 1024 });
  });
  it("leaves small images unchanged", () => {
    expect(scaledSize(800, 600)).toEqual({ w: 800, h: 600 });
  });
  it("never returns a zero side", () => {
    expect(scaledSize(10000, 1)).toEqual({ w: 1024, h: 1 });
  });
});

describe("constants", () => {
  it("allows 30 photos", () => {
    expect(MAX_PHOTOS).toBe(30);
  });
});
