import { previewFrames, progressView } from "~/lib/progress";

const scan = { scanId: "s", editToken: "t", shareSlug: "x" };

test("preparing (and the brief capture state before it) shows a small start value", () => {
  expect(progressView({ k: "preparing" }, 0, 4)).toEqual({ phase: "preparing", value: 0.04, step: -1 });
  expect(progressView({ k: "capture" }, 0, 4)).toEqual({ phase: "preparing", value: 0.04, step: -1 });
});

test("uploading follows the uploaded frames", () => {
  expect(progressView({ k: "uploading", done: 6, total: 24 }, 0, 4)).toEqual({ phase: "uploading", value: 0.25, step: -1 });
  expect(progressView({ k: "uploading", done: 0, total: 0 }, 0, 4).value).toBe(0);
});

test("analysing eases toward 92 % and ticks a step every 8 s", () => {
  const at0 = progressView({ k: "analyzing", scan }, 0, 4);
  expect(at0).toEqual({ phase: "analyzing", value: 0, step: 0 });
  const at20 = progressView({ k: "analyzing", scan }, 20, 4);
  expect(at20.value).toBeCloseTo(0.92 * (1 - Math.exp(-20 / 18)), 5);
  expect(at20.step).toBe(2);
  const late = progressView({ k: "analyzing", scan }, 600, 4);
  expect(late.value).toBeLessThanOrEqual(0.92);
  expect(late.step).toBe(3);
});

test("previewFrames keeps up to 12 frames spread over the clip", () => {
  const uris = Array.from({ length: 24 }, (_, i) => `f${i}`);
  const picked = previewFrames(uris);
  expect(picked).toHaveLength(12);
  expect(picked[0]).toBe("f0");
  expect(picked[1]).toBe("f2");
  expect(previewFrames(["a", "b"])).toEqual(["a", "b"]);
  expect(previewFrames([])).toEqual([]);
});
