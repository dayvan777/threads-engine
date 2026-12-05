import { filledTiles, pickKeyframes, previewFrames, progressView } from "~/lib/progress";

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

test("pickKeyframes: up to 6 evenly spaced, from the middle of each stretch (the first frame often still moves)", () => {
  expect(pickKeyframes(24)).toEqual([2, 6, 10, 14, 18, 22]);
  expect(pickKeyframes(12)).toEqual([1, 3, 5, 7, 9, 11]);
  expect(pickKeyframes(30)).toEqual([2, 7, 12, 17, 22, 27]);
  expect(pickKeyframes(4)).toEqual([0, 1, 2, 3]);
  expect(pickKeyframes(0)).toEqual([]);
  const picked = pickKeyframes(25);
  expect(new Set(picked).size).toBe(6);
  expect(Math.max(...picked)).toBeLessThan(25);
});
