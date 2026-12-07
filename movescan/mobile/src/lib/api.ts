import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { WaitlistInput } from "@/domain/forms";
import type { Created, Outcome } from "@/client/api";
import type { BookingResult, FirmPublic, LatestRequestResponse, OffersResponse, QuoteRequestCreated, QuoteRequestInput } from "@/client/marketTypes";

export type { Created, Outcome };
export type * from "@/client/marketTypes";
export { CONSENT_TEXT_DE, CONSENT_TEXT_EN, consentTextFor } from "@/domain/consent";

/** Uploads one local file to a signed URL and returns the HTTP status. */
export type Uploader = (url: string, fileUri: string) => Promise<number>;

export class ApiError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code);
  }
}

const UPLOAD_WORKERS = 4;
const UPLOAD_ATTEMPTS = 3;

export function createApi(o: {
  baseUrl: string;
  deviceId: string;
  fetch?: typeof fetch;
  upload: Uploader;
  sleep?: (ms: number) => Promise<void>;
}) {
  const doFetch = o.fetch ?? fetch;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  async function call<T>(path: string, init: { method?: string; token?: string; body?: unknown } = {}): Promise<T> {
    let res: Response;
    try {
      res = await doFetch(`${o.baseUrl}${path}`, {
        method: init.method ?? "GET",
        headers: {
          "content-type": "application/json",
          cookie: `msd=${o.deviceId}`,
          ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
        },
        ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      });
    } catch {
      throw new ApiError("network", 0);
    }
    const body = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new ApiError(body.error ?? "server", res.status);
    return body;
  }

  return {
    /** `frameRooms`: the room tagged for each frame (null where none), sent only when the user tagged rooms. */
    create: (b: { turnstileToken: string; locale: Locale; frameCount: number; frameRooms?: (string | null)[]; firmSlug?: string }) =>
      call<Created>("/api/scans", { method: "POST", body: b }),

    async upload(urls: string[], fileUris: string[], onProgress: (done: number) => void): Promise<void> {
      let done = 0;
      // Once one frame has failed (or progress refused to go on), no worker starts another.
      let stopped = false;
      const queue = fileUris.map((uri, i) => ({ uri, url: urls[i]! }));
      const next = () => (stopped ? undefined : queue.shift());
      const work = async () => {
        for (let job = next(); job; job = next()) {
          let failed = true;
          let status = 0;
          for (let attempt = 0; attempt < UPLOAD_ATTEMPTS; attempt++) {
            try {
              status = await o.upload(job.url, job.uri);
              if (status >= 200 && status < 300) {
                failed = false;
                break;
              }
            } catch {
              status = 0;
            }
            if (attempt < UPLOAD_ATTEMPTS - 1) await sleep(500 * (attempt + 1));
          }
          if (failed) throw new ApiError(status ? "upload" : "network", status);
          onProgress(++done);
        }
      };
      const worker = async () => {
        try {
          await work();
        } catch (e) {
          stopped = true;
          throw e;
        }
      };
      await Promise.all(Array.from({ length: UPLOAD_WORKERS }, worker));
    },

    analyze: (id: string, token: string) => call<Outcome>(`/api/scans/${id}/analyze`, { method: "POST", token }),
    get: (id: string, token: string) => call<Outcome & { shareSlug: string }>(`/api/scans/${id}`, { token }),
    saveItems: (id: string, token: string, items: Item[]) =>
      call<{ items: Item[]; totals: Totals; priceGuide?: PriceGuide }>(`/api/scans/${id}`, {
        method: "PATCH", token, body: { items },
      }),
    /** Where to send the result of a queued scan. */
    async notifyEmail(id: string, token: string, email: string): Promise<void> {
      await call(`/api/scans/${id}`, { method: "PATCH", token, body: { notifyEmail: email } });
    },
    async share(id: string): Promise<void> {
      await call(`/api/scans/${id}/share`, { method: "POST" });
    },
    requestQuotes: (scanId: string, token: string, input: QuoteRequestInput) =>
      call<QuoteRequestCreated>(`/api/scans/${scanId}/quote-requests`, { method: "POST", token, body: input }),
    /** The scan's newest request (the keychain lost its record, or the scan was opened on another device). */
    latestRequest: (scanId: string, token: string) => call<LatestRequestResponse>(`/api/scans/${scanId}/quote-requests`, { token }),
    offers: (requestId: string, token: string) => call<OffersResponse>(`/api/quote-requests/${requestId}/offers`, { token }),
    /** `totalCents`: the price shown; a changed offer answers 409 conflict. */
    book: (offerId: string, token: string, moveDate: string, totalCents: number) =>
      call<BookingResult>(`/api/offers/${offerId}/book`, { method: "POST", token, body: { moveDate, totalCents } }),
    withdraw: (requestId: string, token: string) => call<{ ok: true }>(`/api/quote-requests/${requestId}/withdraw`, { method: "POST", token }),
    firm: (slug: string) => call<FirmPublic>(`/api/firms/${encodeURIComponent(slug)}`),
    /** The server checks Turnstile on every form post. */
    async waitlist(b: WaitlistInput & { turnstileToken: string }): Promise<void> {
      await call("/api/waitlist", { method: "POST", body: b });
    },
  };
}

export type Api = ReturnType<typeof createApi>;
