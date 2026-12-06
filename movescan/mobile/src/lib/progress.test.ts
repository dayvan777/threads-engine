import { filledTiles, gridWindow, previewFrames, progressView } from "~/lib/progress";

const scan = { scanId: "s", editToken: "t", shareSlug: "x" };

test("preparing (and the brief capture state before it) has nothing to count yet", () => {
  expect(progressView({ k: "preparing" })).toEqual({ phase: "preparing", done: 0, total: 0 });
  expect(progressView({ k: "capture" })).toEqual({ phase: "preparing", done: 0, total: 0 });
});

test("uploading counts the uploaded frames; analysing has no count, only the phase", () => {
  expect(progressView({ k: "uploading", done: 9, total: 24 })).toEqual({ phase: "uploading", done: 9, total: 24 });
  expect(progressView({ k: "analyzing", scan })).toEqual({ phase: "analyzing", done: 0, total: 0 });
});

test("filledTiles: none while preparing, the uploaded ones while uploading, all while analysing", () => {
  expect(filledTiles(progressView({ k: "preparing" }), 24)).toBe(0);
  expect(filledTiles(progressView({ k: "uploading", done: 9, total: 24 }), 24)).toBe(9);
  expect(filledTiles(progressView({ k: "uploading", done: 30, total: 24 }), 24)).toBe(24);
  expect(filledTiles(progressView({ k: "analyzing", scan }), 24)).toBe(24);
});

test("previewFrames keeps every frame of the scan (at most 30), each with its number", () => {
  const uris = Array.from({ length: 24 }, (_, i) => `f${i}`);
  const kept = previewFrames(uris);
  expect(kept).toHaveLength(24);
  expect(kept[0]).toEqual({ uri: "f0", n: 1 });
  expect(kept[23]).toEqual({ uri: "f23", n: 24 });
  expect(previewFrames(Array.from({ length: 40 }, (_, i) => `p${i}`))).toHaveLength(30);
  expect(previewFrames([])).toEqual([]);
});

describe("gridWindow", () => {
  it("shows every frame when they fit", () => {
    expect(gridWindow(6, 2)).toEqual({ start: 0, shown: 6, more: 0 });
    expect(gridWindow(8, 7)).toEqual({ start: 0, shown: 8, more: 0 });
  });

  it("keeps the frame being uploaded in view and counts the rest on the last tile", () => {
    expect(gridWindow(24, 5)).toEqual({ start: 0, shown: 7, more: 17 });
    expect(gridWindow(24, 12)).toEqual({ start: 7, shown: 7, more: 10 });
    expect(gridWindow(24, 23)).toEqual({ start: 17, shown: 7, more: 0 });
  });

  it("starts at the beginning when nothing is current (preparing, analysing, failed)", () => {
    expect(gridWindow(24, null)).toEqual({ start: 0, shown: 7, more: 17 });
  });
});
