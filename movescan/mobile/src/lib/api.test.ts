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

test("marketplace calls hit the consumer endpoints with the edit token", async () => {
  const f = vi.fn(async () => json(200, { requestId: "r1", offersExpected: 3 }));
  const { api } = make(f as unknown as typeof fetch);
  const input = {
    from: { street: "Weserstr. 34", plz: "12045", floor: 3, elevator: false, parkingPermit: true },
    to: { street: "Florapromenade 9", plz: "13187", floor: 0, elevator: true, parkingPermit: false },
    wantsBoxes: true, window: { earliest: "2026-12-15", latest: "2026-12-20" },
    contact: { name: "Anna Beispiel", phone: "+49 30 123456", email: "anna@example.de" },
    consent: true as const, consentText: "x",
  };
  await api.requestQuotes("scan1", "tok", input);
  await api.offers("r1", "tok");
  await api.book("o1", "tok", "2026-12-16", 164000);
  await api.firm("umzuege-nord");
  await api.latestRequest("scan1", "tok");
  await api.withdraw("r1", "tok");
  const calls = f.mock.calls as unknown as [string, RequestInit][];
  expect(calls.map(([u, i]) => `${i.method} ${u}`)).toEqual([
    "POST https://api.test/api/scans/scan1/quote-requests",
    "GET https://api.test/api/quote-requests/r1/offers",
    "POST https://api.test/api/offers/o1/book",
    "GET https://api.test/api/firms/umzuege-nord",
    "GET https://api.test/api/scans/scan1/quote-requests",
    "POST https://api.test/api/quote-requests/r1/withdraw",
  ]);
  expect((calls[5]![1].headers as Record<string, string>).authorization).toBe("Bearer tok");
  expect(JSON.parse(calls[0]![1].body as string)).toEqual(input);
  expect(JSON.parse(calls[2]![1].body as string)).toEqual({ moveDate: "2026-12-16", totalCents: 164000 });
  expect((calls[1]![1].headers as Record<string, string>).authorization).toBe("Bearer tok");
});

test("create forwards the firm slug of a customer link", async () => {
  const f = vi.fn(async () => json(200, { scanId: "a", shareSlug: "b", editToken: "c", uploadUrls: [] }));
  await make(f as unknown as typeof fetch).api.create({ turnstileToken: "t", locale: "de", frameCount: 1, firmSlug: "umzuege-nord" });
  const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(init.body as string)).toMatchObject({ firmSlug: "umzuege-nord" });
});

test("the app can send the consent text verbatim", async () => {
  const m = await import("~/lib/api");
  expect(m.consentTextFor("de")).toBe(m.CONSENT_TEXT_DE);
  expect(m.consentTextFor("en")).toBe(m.CONSENT_TEXT_EN);
  expect(m.CONSENT_TEXT_DE.length).toBeGreaterThan(50);
});
