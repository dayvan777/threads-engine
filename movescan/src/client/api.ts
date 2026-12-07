import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { Tariff } from "@/domain/quote";
import type { FailReason } from "@/server/store/types";
import type { BookingResult, FirmPublic, LatestRequestResponse, OffersResponse, QuoteRequestCreated, QuoteRequestInput } from "./marketTypes";

export type * from "./marketTypes";
export { CONSENT_TEXT_DE, CONSENT_TEXT_EN, consentTextFor } from "@/domain/consent";

export type Outcome =
  | { status: "done"; items: Item[]; totals: Totals; priceGuide?: PriceGuide }
  | { status: "queued" | "analyzing" | "created" }
  | { status: "failed"; reason: FailReason };

export class ApiError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code);
  }
}

async function call<T>(url: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError("network", 0);
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(body.error ?? "server", res.status);
  return body;
}

export type Created = { scanId: string; shareSlug: string; editToken: string; uploadUrls: string[] };

export const api = {
  create: (b: { turnstileToken: string; locale: Locale; frameCount: number; frameRooms?: (string | null)[]; firmSlug?: string }) =>
    call<Created>("/api/scans", { method: "POST", body: JSON.stringify(b) }),

  async upload(urls: string[], blobs: Blob[], onProgress: (done: number) => void) {
    let done = 0;
    const queue = blobs.map((b, i) => ({ b, url: urls[i]! }));
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        let lastErr: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const r = await fetch(job.url, { method: "PUT", body: job.b, headers: { "content-type": "image/jpeg", "x-upsert": "true" } });
            if (!r.ok) throw new ApiError("upload", r.status);
            lastErr = undefined;
            break;
          } catch (e) {
            lastErr = e;
            await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
          }
        }
        if (lastErr) throw lastErr instanceof ApiError ? lastErr : new ApiError("network", 0);
        onProgress(++done);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  },

  analyze: (id: string, token: string) => call<Outcome>(`/api/scans/${id}/analyze`, { method: "POST", token }),
  get: (id: string, token: string) => call<Outcome & { shareSlug: string }>(`/api/scans/${id}`, { token }),
  saveItems: (id: string, token: string, items: Item[]) =>
    call<{ items: Item[]; totals: Totals; priceGuide?: PriceGuide }>(`/api/scans/${id}`, {
      method: "PATCH", token, body: JSON.stringify({ items }),
    }),
  notify: (id: string, token: string, email: string) =>
    call<{ ok: true }>(`/api/scans/${id}`, { method: "PATCH", token, body: JSON.stringify({ notifyEmail: email }) }),
  share: (id: string) => call<{ ok: true }>(`/api/scans/${id}/share`, { method: "POST" }),

  requestQuotes: (scanId: string, token: string, input: QuoteRequestInput) =>
    call<QuoteRequestCreated>(`/api/scans/${scanId}/quote-requests`, { method: "POST", token, body: JSON.stringify(input) }),
  /** The scan's newest request (to pick it up again on another device or after clearing site data). */
  latestRequest: (scanId: string, token: string) => call<LatestRequestResponse>(`/api/scans/${scanId}/quote-requests`, { token }),
  offers: (requestId: string, token: string) => call<OffersResponse>(`/api/quote-requests/${requestId}/offers`, { token }),
  /** `totalCents`: the price shown; a changed offer answers 409 conflict. */
  book: (offerId: string, token: string, moveDate: string, totalCents: number) =>
    call<BookingResult>(`/api/offers/${offerId}/book`, { method: "POST", token, body: JSON.stringify({ moveDate, totalCents }) }),
  withdraw: (requestId: string, token: string) => call<{ ok: true }>(`/api/quote-requests/${requestId}/withdraw`, { method: "POST", token }),
  firm: (slug: string) => call<FirmPublic>(`/api/firms/${encodeURIComponent(slug)}`),
};

/** Firm dashboard calls; the session cookie authenticates them. */
export const firmApi = {
  onboard: (b: { name: string; legalName: string; city: string; depotPlz: string; serviceRadiusKm: number; cancellationTerms?: string }) =>
    call<{ slug: string }>("/api/firm/onboard", { method: "POST", body: JSON.stringify(b) }),
  /** "" removes the terms. */
  saveCancellationTerms: (cancellationTerms: string) =>
    call<{ cancellationTerms: string | null }>("/api/firm/settings", { method: "PUT", body: JSON.stringify({ cancellationTerms }) }),
  respondToBooking: (requestId: string, action: "confirm" | "cancel") =>
    call<{ status: "confirmed" | "cancelled" }>(`/api/firm/requests/${requestId}/booking`, { method: "POST", body: JSON.stringify({ action }) }),
  saveTariff: (tariff: Tariff) => call<{ tariff: Tariff }>("/api/firm/tariff", { method: "PUT", body: JSON.stringify(tariff) }),
  sendOffer: (requestId: string, b: { totalEur?: number; earliestDate: string }) =>
    call<{ id: string; status: "sent"; totalEur: number }>(`/api/firm/requests/${requestId}/offer`, { method: "POST", body: JSON.stringify(b) }),
  decline: (requestId: string) => call<{ ok: true }>(`/api/firm/requests/${requestId}/decline`, { method: "POST" }),
};

export type Session = { scanId: string; editToken: string; shareSlug: string };
const KEY = "movescan:scan";

export const session = {
  load(): Session | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  },
  save(s: Session) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* resume just won't work */
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
