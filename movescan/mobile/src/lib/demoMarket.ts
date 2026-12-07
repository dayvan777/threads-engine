import type { Locale } from "@/domain/funFacts";
import type { Item, Totals } from "@/domain/inventory";
import { computeQuote } from "@/domain/quote";
import { DEMO_FIRMS } from "@/server/market/defaults";
import { addDaysIso, todayBerlin } from "@/client/festpreis";
import {
  ApiError, type BookingResult, type MarketOffer, type OffersResponse, type QuoteRequestCreated, type QuoteRequestInput, type QuoteRequestSummary,
} from "~/lib/api";
import { recordFor, type FestpreisRecord } from "@/client/festpreisRecord";

/**
 * The marketplace of the web demo build (EXPO_PUBLIC_DEMO=1; nothing reaches a server): the three seeded demo firms
 * price the sample flat with the real engine and their real tariffs. Offers come in one after another, so the waiting
 * state is visible. Distances are fixed demo values (the PLZ table is server-only).
 */
export type MarketApi = {
  requestQuotes(input: QuoteRequestInput): Promise<QuoteRequestCreated>;
  /** The scan's newest request as the server keeps it, null when there is none. */
  latest(): Promise<QuoteRequestSummary | null>;
  offers(requestId: string): Promise<OffersResponse>;
  /** `totalCents`: the price shown; a changed or expired offer answers 409 conflict. */
  book(offerId: string, moveDate: string, totalCents: number): Promise<BookingResult>;
  /** Withdraws an open request (409 once a booking was asked for). */
  withdraw(requestId: string): Promise<void>;
  /** The language the scan was made in: the consent text sent with a request must be that language's text. */
  scanLocale(): Promise<Locale>;
};

const DEPOT_KM = [9, 3, 6] as const;
const FROM_TO_KM = 11;
const VALID_MS = 72 * 3_600_000;
/** When each offer (cheapest first) shows up after the request. */
export const DEMO_DELAYS_MS = [4_000, 25_000, 45_000] as const;

type Req = {
  id: string;
  createdAt: number;
  input: QuoteRequestInput;
  status: OffersResponse["requestStatus"];
  /** contact and streets removed (withdrawn) */
  redacted: boolean;
  offers: (Omit<MarketOffer, "expired"> & { visibleAt: number })[];
};

export function createDemoMarket(o: { scan: () => { items: Item[]; totals: Totals } | null; now?: () => number; locale?: () => Locale }) {
  const now = o.now ?? Date.now;
  const requests = new Map<string, Req>();
  let seq = 0;

  function create(input: QuoteRequestInput, createdAt: number, scan = o.scan()): Req {
    if (!scan) throw new ApiError("conflict", 409);
    const id = `demo-request-${++seq}`;
    const priced = DEMO_FIRMS.map((firm, i) => {
      const quote = computeQuote({
        items: scan.items, totals: scan.totals, tariff: firm.tariff,
        details: { from: input.from, to: input.to, depotToFromKm: DEPOT_KM[i]!, fromToKm: FROM_TO_KM, toToDepotKm: DEPOT_KM[i]!, wantsBoxes: input.wantsBoxes },
      });
      return { firm, quote };
    }).sort((a, b) => a.quote.totalEur - b.quote.totalEur);
    const req: Req = {
      id, createdAt, input, status: "open", redacted: false,
      offers: priced.map(({ firm, quote }, i) => ({
        // the demo firms gave no cancellation terms: the sheet says they come with the confirmation
        id: `${id}-offer-${i + 1}`, firm: { name: firm.name, city: firm.city, cancellationTerms: null }, status: "sent" as const, quote, adjusted: false,
        totalEur: quote.totalEur, totalCents: Math.round(quote.totalEur * 100), earliestDate: input.window.earliest, validUntil: new Date(createdAt + VALID_MS).toISOString(),
        booking: null, visibleAt: createdAt + DEMO_DELAYS_MS[i]!,
      })),
    };
    requests.set(id, req);
    return req;
  }

  const expired = (x: Pick<MarketOffer, "status" | "validUntil">) => x.status === "sent" && !!x.validUntil && now() > Date.parse(x.validUntil);
  /** an offer that can still lead to a booking (not yet shown ones count: they are on their way) */
  const live = (r: Req) => r.offers.some((x) => x.status === "accepted" || !expired(x));

  const view = (r: Req): OffersResponse => ({
    requestId: r.id,
    requestStatus: r.status,
    offersExpected: r.status === "closed" && r.redacted ? 0 : r.offers.length,
    renewable: r.status === "closed" || (r.status === "open" && !live(r)),
    offers: r.status === "closed" && r.redacted
      ? []
      : r.offers
        .filter((x) => x.visibleAt <= now() || x.booking)
        .map(({ visibleAt: _, ...x }) => ({ ...x, expired: expired(x) })),
  });

  const api: MarketApi = {
    async requestQuotes(input) {
      if (input.consent !== true) throw new ApiError("invalid", 400);
      const open = [...requests.values()].find((r) => r.status === "open");
      if (open && live(open)) throw new ApiError("conflict", 409);
      if (open) open.status = "closed"; // nothing left in it: closed so a new one can start
      const r = create(input, now());
      return { requestId: r.id, offersExpected: r.offers.length };
    },
    async offers(requestId) {
      const r = requests.get(requestId);
      if (!r) throw new ApiError("not_found", 404);
      return view(r);
    },
    async latest() {
      const r = [...requests.values()].at(-1);
      if (!r) return null;
      return {
        id: r.id, status: r.status, createdAt: new Date(r.createdAt).toISOString(), offersExpected: view(r).offersExpected, redacted: r.redacted,
        from: r.input.from, to: r.input.to, window: r.input.window, wantsBoxes: r.input.wantsBoxes,
      };
    },
    async withdraw(requestId) {
      const r = requests.get(requestId);
      if (!r) throw new ApiError("not_found", 404);
      if (r.status === "booked") throw new ApiError("conflict", 409);
      r.status = "closed";
      r.redacted = true;
    },
    async book(offerId, moveDate, totalCents) {
      const r = [...requests.values()].find((x) => x.offers.some((y) => y.id === offerId));
      const offer = r?.offers.find((y) => y.id === offerId);
      if (!r || !offer) throw new ApiError("not_found", 404);
      if (offer.booking) return { id: offer.booking.id, offerId, moveDate: offer.booking.moveDate, status: offer.booking.status, createdAt: new Date(now()).toISOString() };
      if (r.status !== "open" || offer.totalCents !== totalCents || expired(offer)) throw new ApiError("conflict", 409);
      if (moveDate < r.input.window.earliest || moveDate > r.input.window.latest) throw new ApiError("invalid", 400);
      r.status = "booked";
      offer.status = "accepted";
      offer.booking = { id: `${offerId}-booking`, moveDate, status: "requested" };
      r.offers = r.offers.filter((y) => y === offer || y.visibleAt <= now());
      return { id: offer.booking.id, offerId, moveDate, status: "requested", createdAt: new Date(now()).toISOString() };
    },
    scanLocale: async () => o.locale?.() ?? "de",
  };

  /**
   * Puts the demo where a screenshot starts: a request sent a moment ago with one offer in (`waiting`), all three in
   * (`offers`), or the cheapest one booked (`booked`). Returns the record the app would have saved.
   */
  function seed(kind: "waiting" | "offers" | "booked", scanId: string, scan: { items: Item[]; totals: Totals }): FestpreisRecord {
    const today = todayBerlin(new Date(now()));
    const input: QuoteRequestInput = {
      from: { street: "Weserstr. 34", plz: "12047", floor: 3, elevator: false, parkingPermit: false },
      to: { street: "Florapromenade 9", plz: "13187", floor: 0, elevator: false, parkingPermit: false },
      wantsBoxes: false,
      window: { earliest: addDaysIso(today, 10), latest: addDaysIso(today, 24) },
      contact: { name: "Demo", phone: "030 000000", email: "demo@example.de" },
      consent: true,
      consentText: "",
    };
    const ago = kind === "waiting" ? DEMO_DELAYS_MS[0] + 1_000 : 7 * 60_000;
    const r = create(input, now() - ago, scan);
    const record = recordFor(scanId, input, { requestId: r.id, offersExpected: r.offers.length }, r.createdAt);
    if (kind === "booked") {
      const offer = r.offers[0]!;
      const moveDate = input.window.earliest;
      r.status = "booked";
      offer.status = "accepted";
      offer.booking = { id: `${offer.id}-booking`, moveDate, status: "requested" };
      record.booking = { offerId: offer.id, moveDate, firm: offer.firm.name, totalEur: offer.totalEur };
    }
    return record;
  }

  return { api, seed };
}

export type DemoMarket = ReturnType<typeof createDemoMarket>;
