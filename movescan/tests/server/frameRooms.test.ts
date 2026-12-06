import { describe, expect, it } from "vitest";
import { FrameRoomsSchema, frameRoomsFor } from "@/server/scans/frameRooms";
import { scanUserText, SCAN_SYSTEM_PROMPT } from "@/server/ai/prompt";

describe("FrameRoomsSchema", () => {
  it("accepts strings and nulls, trimmed", () => {
    expect(FrameRoomsSchema.parse(["  Küche ", null, "Flur"])).toEqual(["Küche", null, "Flur"]);
  });
  it("turns blank strings into null", () => {
    expect(FrameRoomsSchema.parse(["   "])).toEqual([null]);
  });
  it("rejects labels over 40 chars and non-strings", () => {
    expect(FrameRoomsSchema.safeParse(["x".repeat(41)]).success).toBe(false);
    expect(FrameRoomsSchema.safeParse([3]).success).toBe(false);
  });
  it("accepts a label of exactly 40 chars", () => {
    expect(FrameRoomsSchema.safeParse(["x".repeat(40)]).success).toBe(true);
  });
});

describe("frameRoomsFor", () => {
  it("normalises missing or mismatched stored hints to nulls", () => {
    expect(frameRoomsFor(null, 2)).toEqual([null, null]);
    expect(frameRoomsFor(["A"], 2)).toEqual([null, null]);
    expect(frameRoomsFor(["A", null], 2)).toEqual(["A", null]);
  });
});

describe("scanUserText with room hints", () => {
  it("is unchanged without hints", () => {
    expect(scanUserText("de", 2)).toBe(scanUserText("de", 2, [null, null]));
    expect(scanUserText("de", 2)).not.toContain("filmed in");
  });
  it("lists only tagged images, 1-based", () => {
    const t = scanUserText("de", 3, [null, "Küche", null]);
    expect(t).toContain("Image 2 was filmed in: Küche (user-tagged).");
    expect(t).not.toContain("Image 1 was");
    expect(t).not.toContain("Image 3 was");
  });
  it("system prompt makes tags authoritative and describes uncertain", () => {
    expect(SCAN_SYSTEM_PROMPT).toMatch(/user-tagged/);
    expect(SCAN_SYSTEM_PROMPT).toMatch(/uncertain/);
  });
});
