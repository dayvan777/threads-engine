import { ApiError, createApi } from "~/lib/api";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const make = (fetchImpl: typeof fetch, upload = vi.fn(async () => 200)) => ({
  upload,
  api: createApi({ baseUrl: "https://api.test", deviceId: "dev1234567890123456", fetch: fetchImpl, upload, sleep: async () => {} }),
});

test("sends device cookie and bearer", async () => {
  const f = vi.fn(async () => json(200, { status: "queued", shareSlug: "s" }));
  await make(f as unknown as typeof fetch).api.get("scan1", "t");
  const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1];
  const h = init.headers as Record<string, string>;
  expect(h.cookie).toBe("msd=dev1234567890123456");
  expect(h.authorization).toBe("Bearer t");
});

test("maps error body to ApiError", async () => {
  const f = vi.fn(async () => json(429, { error: "device_limit" }));
  const err = await make(f as unknown as typeof fetch).api.analyze("x", "t").catch((e) => e);
  expect(err).toBeInstanceOf(ApiError);
  expect(err).toMatchObject({ code: "device_limit", status: 429 });
});

test("network failure → ApiError network", async () => {
  const f = vi.fn(async () => { throw new TypeError("fail"); });
  const err = await make(f as unknown as typeof fetch).api.share("x").catch((e) => e);
  expect(err).toMatchObject({ code: "network", status: 0 });
});

test("upload retries 3 times then throws network", async () => {
  const up = vi.fn(async () => { throw new Error("boom"); });
  const { api } = make(vi.fn() as unknown as typeof fetch, up as never);
  const err = await api.upload(["u1"], ["f1"], () => {}).catch((e) => e);
  expect(err).toMatchObject({ code: "network", status: 0 });
  expect(up).toHaveBeenCalledTimes(3);
});

test("upload reports progress per frame", async () => {
  const { api } = make(vi.fn() as unknown as typeof fetch);
  const seen: number[] = [];
  await api.upload(["u1", "u2"], ["f1", "f2"], (n) => seen.push(n));
  expect(seen).toEqual([1, 2]);
});

test("upload starts no further frames once one has failed", async () => {
  // f0 is refused at once; every other frame takes a timer tick, so f0 fails while f1–f3 are under way.
  const up = vi.fn(async (_url: string, uri: string) =>
    uri === "f0" ? 403 : new Promise<number>((r) => setTimeout(() => r(200), 0)));
  const { api } = make(vi.fn() as unknown as typeof fetch, up as never);
  const uris = Array.from({ length: 10 }, (_, i) => `f${i}`);
  const err = await api.upload(uris, uris, () => {}).catch((e) => e);
  expect(err).toMatchObject({ code: "upload", status: 403 });
  await new Promise((r) => setTimeout(r, 10));
  // f0's three attempts plus the three frames already under way; f4–f9 never start.
  expect(up).toHaveBeenCalledTimes(6);
});

test("absolute URLs", async () => {
  const f = vi.fn(async () => json(200, { scanId: "a", shareSlug: "b", editToken: "c", uploadUrls: [] }));
  await make(f as unknown as typeof fetch).api.create({ turnstileToken: "t", locale: "de", frameCount: 1 });
  expect((f.mock.calls[0] as unknown as [string])[0]).toBe("https://api.test/api/scans");
});

test("create sends the frame rooms with the scan", async () => {
  const f = vi.fn(async () => json(200, { scanId: "a", shareSlug: "b", editToken: "c", uploadUrls: [] }));
  await make(f as unknown as typeof fetch).api.create({ turnstileToken: "t", locale: "de", frameCount: 2, frameRooms: ["Flur", null] });
  const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(init.body as string)).toEqual({ turnstileToken: "t", locale: "de", frameCount: 2, frameRooms: ["Flur", null] });
});

test("notifyEmail PATCHes the scan with the email and bearer token", async () => {
  const f = vi.fn(async () => json(200, { ok: true }));
  await make(f as unknown as typeof fetch).api.notifyEmail("scan1", "tok", "a@b.de");
  const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://api.test/api/scans/scan1");
  expect(init.method).toBe("PATCH");
  expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
  expect(JSON.parse(init.body as string)).toEqual({ notifyEmail: "a@b.de" });
});

test("waitlist posts the form with its Turnstile token", async () => {
  const f = vi.fn(async () => json(200, { ok: true }));
  await make(f as unknown as typeof fetch).api.waitlist({
    email: "a@b.de", country: "DE", plz: "10115", locale: "de", consent: true, turnstileToken: "tt",
  });
  const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://api.test/api/waitlist");
  expect(JSON.parse(init.body as string)).toMatchObject({ email: "a@b.de", turnstileToken: "tt" });
});
