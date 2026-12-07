import { z } from "zod";
import type { Locale } from "@/domain/funFacts";
import type { ExtraKey, Quote, QuoteLine } from "@/domain/quote";
import { consentTextFor } from "@/domain/consent";
import { fmt, formatNumber } from "@/lib/i18n";
import type { FestpreisDict } from "@/lib/i18n/festpreis";
import type { MarketOffer, OffersResponse, QuoteRequestInput } from "./marketTypes";

/**
 * The Festpreis flow without UI, shared by the web result page and the app: the request form's checks (the same rules
 * as the server's zod schema, minus the PLZ lookup only the server can do), when to stop polling for offers, the days a
 * booking can take, and how a quote reads (line labels, included / extra chips).
 */

export type AddressDraft = { street: string; plz: string; floor: number; elevator: boolean; parkingPermit: boolean };
export type RequestDraft = {
  from: AddressDraft;
  to: AddressDraft;
  /** YYYY-MM-DD, "" when not picked */
  earliest: string;
  latest: string;
  wantsBoxes: boolean;
  name: string;
  phone: string;
  email: string;
  consent: boolean;
};

export const MAX_FLOOR = 30;
export const emptyAddress = (): AddressDraft => ({ street: "", plz: "", floor: 0, elevator: false, parkingPermit: false });

export function emptyDraft(today: string): RequestDraft {
  return {
    from: emptyAddress(), to: emptyAddress(), earliest: addDaysIso(today, 14), latest: addDaysIso(today, 28),
    wantsBoxes: false, name: "", phone: "", email: "", consent: false,
  };
}

export type FieldKey = "from.street" | "from.plz" | "to.street" | "to.plz" | "earliest" | "latest" | "name" | "phone" | "email" | "consent";
export type FieldError = keyof FestpreisDict["form"]["errors"];
export const FIELD_ORDER: readonly FieldKey[] = ["from.street", "from.plz", "to.street", "to.plz", "earliest", "latest", "name", "phone", "email", "consent"];

const DAY_MS = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(s: string): boolean {
  if (!ISO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
export const addDaysIso = (iso: string, days: number) => new Date(+new Date(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Today's calendar date in Germany (the server checks the window against it). */
export function todayBerlin(now: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
}

const email = z.email().max(254);
const PHONE = /^[0-9 +-]{6,30}$/;
const PLZ = /^\d{5}$/;

/** Field → what is wrong with it; empty when the draft can be sent. */
export function requestErrors(d: RequestDraft, today: string): Partial<Record<FieldKey, FieldError>> {
  const e: Partial<Record<FieldKey, FieldError>> = {};
  for (const side of ["from", "to"] as const) {
    const a = d[side];
    const street = a.street.trim();
    if (street.length < 3 || street.length > 120) e[`${side}.street`] = "street";
    if (!PLZ.test(a.plz.trim())) e[`${side}.plz`] = "plz";
  }
  if (!isIsoDate(d.earliest)) e.earliest = "date";
  else if (d.earliest < today) e.earliest = "past";
  if (!isIsoDate(d.latest)) e.latest = "date";
  else if (d.latest > addDaysIso(today, 365)) e.latest = "far";
  else if (isIsoDate(d.earliest) && d.latest < d.earliest) e.latest = "order";
  const name = d.name.trim();
  if (name.length < 2 || name.length > 80) e.name = "name";
  if (!PHONE.test(d.phone.trim())) e.phone = "phone";
  if (!email.safeParse(d.email.trim()).success) e.email = "email";
  if (!d.consent) e.consent = "consent";
  return e;
}

const clampFloor = (n: number) => Math.max(0, Math.min(MAX_FLOOR, Math.round(n)));
const address = (a: AddressDraft) => ({
  street: a.street.trim(), plz: a.plz.trim(), floor: clampFloor(a.floor), elevator: a.elevator, parkingPermit: a.parkingPermit,
});

/** The request body; the consent text is the scan language's text, word for word. */
export function toRequestInput(d: RequestDraft, locale: Locale): QuoteRequestInput {
  return {
    from: address(d.from),
    to: address(d.to),
    wantsBoxes: d.wantsBoxes,
    window: { earliest: d.earliest, latest: d.latest },
    contact: { name: d.name.trim(), phone: d.phone.trim(), email: d.email.trim() },
    consent: true,
    consentText: consentTextFor(locale),
  };
}

/** Server error code → the line shown under the form / the booking button. */
export function requestErrorText(code: string, f: FestpreisDict["form"]["server"]): string {
  if (code === "invalid") return f.invalid;
  if (code === "conflict") return f.conflict;
  if (code === "network") return f.network;
  return f.generic;
}
export function bookErrorText(code: string, f: FestpreisDict["book"]["errors"]): string {
  if (code === "conflict") return f.conflict;
  if (code === "invalid") return f.invalid;
  if (code === "network") return f.network;
  return f.generic;
}

/* ---------- Waiting for offers ---------- */

export const POLL_MS = 10_000;
export const POLL_MAX_MS = 30 * 60_000;
export const MAX_OFFERS = 3;

/** How many offers can still come (never more than three are shown). */
export const offersTarget = (expected: number) => Math.min(MAX_OFFERS, Math.max(0, expected));

/**
 * Whether to ask again in 10 s: not once the request is booked or closed, nobody was asked, every expected offer (at
 * most three) is in, or 30 minutes of polling have passed (after that only pull-to-refresh).
 */
export function keepPolling(o: { startedAt: number; now: number; response: Pick<OffersResponse, "requestStatus" | "offersExpected" | "offers"> | null; expected: number }): boolean {
  if (o.now - o.startedAt >= POLL_MAX_MS) return false;
  const r = o.response;
  const expected = r ? r.offersExpected : o.expected;
  if (offersTarget(expected) === 0) return false;
  if (!r) return true;
  if (r.requestStatus !== "open") return false;
  return r.offers.length < offersTarget(expected);
}

export type FlowPhase = "waiting" | "empty" | "ready" | "booked";

/** Where the request stands, as Mein Umzug / the result page shows it. */
export function flowPhase(r: Pick<OffersResponse, "offersExpected" | "offers" | "requestStatus"> | null, expected: number): FlowPhase {
  if (r?.offers.some((o) => o.booking)) return "booked";
  const target = offersTarget(r ? r.offersExpected : expected);
  if (target === 0) return "empty";
  if (!r || r.offers.length < target) return "waiting";
  return "ready";
}

export const bookedOffer = (r: Pick<OffersResponse, "offers"> | null): MarketOffer | null => r?.offers.find((o) => o.booking) ?? null;

/* ---------- Dates ---------- */

/** Days nobody moves: Sundays and the nationwide public holidays on a fixed date. */
const FIXED_HOLIDAYS = new Set(["01-01", "05-01", "10-03", "12-25", "12-26"]);
export const isRestDay = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay() === 0 || FIXED_HOLIDAYS.has(iso.slice(5));

/**
 * The days a booking can take: inside the request window, not before the offer's earliest date, not before today;
 * Sundays and fixed holidays left out unless nothing else is left. At most `limit` days.
 */
export function bookingDays(o: { window: { earliest: string; latest: string }; earliestDate: string | null; today: string; limit?: number }): string[] {
  const limit = o.limit ?? 60;
  let start = o.window.earliest;
  if (o.earliestDate && o.earliestDate > start) start = o.earliestDate;
  if (o.today > start) start = o.today;
  const all: string[] = [];
  for (let d = start; d <= o.window.latest && all.length < 400; d = addDaysIso(d, 1)) all.push(d);
  const work = all.filter((d) => !isRestDay(d));
  return (work.length ? work : all).slice(0, limit);
}

const parts = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return { wd: d.getUTCDay(), day: d.getUTCDate(), month: d.getUTCMonth() };
};

/** "Mo, 15. Dez" / "Mon 15 Dec". */
export function formatDay(iso: string, locale: Locale, t: Pick<FestpreisDict, "weekdays" | "months">): string {
  const p = parts(iso);
  return locale === "de" ? `${t.weekdays[p.wd]}, ${p.day}. ${t.months[p.month]}` : `${t.weekdays[p.wd]} ${p.day} ${t.months[p.month]}`;
}

/** Weekday and day number for the date strip. */
export function dayTile(iso: string, t: Pick<FestpreisDict, "weekdays">): { weekday: string; day: number } {
  const p = parts(iso);
  return { weekday: t.weekdays[p.wd]!, day: p.day };
}

/** An offer's expiry in German time: "Mi, 10. Dez, 14:30". */
export function formatValidUntil(isoDateTime: string, locale: Locale, t: Pick<FestpreisDict, "weekdays" | "months">): string {
  const at = new Date(isoDateTime);
  let day: string;
  let time: string;
  try {
    day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
    time = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  } catch {
    day = at.toISOString().slice(0, 10);
    time = at.toISOString().slice(11, 16);
  }
  return `${formatDay(day, locale, t)}, ${time}`;
}

/* ---------- Money and quote lines ---------- */

/** "1.640 €"; cents only when there are any ("55,20 €"). */
export function eur(n: number, locale: Locale): string {
  const whole = Math.round(n * 100) % 100 === 0;
  const s = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", {
    minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2,
  }).format(n);
  return `${s} €`;
}

/** "3. OG ohne Aufzug", "EG" (the ground floor needs no lift). */
export function floorText(a: { floor: number; elevator: boolean }, t: FestpreisDict["floor"], withLift = true): string {
  const floor = a.floor === 0 ? t.ground : fmt(t.n, { n: a.floor });
  if (a.floor === 0 || !withLift) return floor;
  return fmt(a.elevator ? t.lift : t.noLift, { floor });
}

export function lineLabel(line: QuoteLine, t: FestpreisDict["book"]["lines"], o: { volumeM3: number; locale: Locale }): string {
  switch (line.key) {
    case "volume": return fmt(t.volume, { volume: formatNumber(o.volumeM3, o.locale) });
    case "distance": return fmt(t.distance, { n: line.qty });
    case "floors": return fmt(t.floors, { n: line.qty });
    case "disassembly": return fmt(t.disassembly, { n: line.qty });
    case "parking": return line.qty >= 2 ? t.parkingBoth : t.parking;
    case "boxes": return fmt(t.boxes, { n: line.qty });
  }
}

export type PriceRow = { label: string; amountEur: number };

/**
 * The booking sheet's breakdown: the quote's lines, then what lies between their sum and the price (the firm's
 * adjustment, its minimum price, or rounding up to full 5 €), so the rows always add up to the total.
 */
export function priceRows(offer: Pick<MarketOffer, "quote" | "totalEur" | "adjusted" | "firm">, t: FestpreisDict["book"]["lines"], o: { volumeM3: number; locale: Locale }): PriceRow[] {
  const rows: PriceRow[] = offer.quote.lines.map((l) => ({ label: lineLabel(l, t, o), amountEur: l.totalEur }));
  const sumCents = offer.quote.lines.reduce((s, l) => s + Math.round(l.totalEur * 100), 0);
  const diff = (Math.round(offer.totalEur * 100) - sumCents) / 100;
  if (Math.abs(diff) >= 0.01) {
    const label = offer.adjusted ? fmt(t.adjusted, { firm: offer.firm.name }) : offer.quote.minimumApplied ? t.minimum : t.rounding;
    rows.push({ label, amountEur: diff });
  }
  return rows;
}

export type Chip = { key: ExtraKey; label: string; state: "in" | "extra"; extraEur?: number };

const LINE_OF: Record<ExtraKey, QuoteLine["key"]> = { montage: "disassembly", boxes: "boxes", parking: "parking" };
const pricedIn = (quote: Quote, key: ExtraKey) => quote.included.includes(key) || quote.lines.some((l) => l.key === LINE_OF[key]);

/** Add-ons still open: offered with a price and not already in the price (the engine also lists charged montage). */
export const openExtras = (quote: Quote) => quote.extras.filter((x) => !pricedIn(quote, x.key));

/**
 * The three extras on an offer card: in the price (included by the firm, or asked for and priced in) or an add-on
 * with its price. An extra that does not apply to this move (nothing to take apart, no boxes) has no chip.
 */
export function offerChips(quote: Quote, t: FestpreisDict["offers"]["chips"]): Chip[] {
  const label: Record<ExtraKey, string> = { montage: t.montage, boxes: t.boxes, parking: t.parking };
  const open = openExtras(quote);
  const chips: Chip[] = [];
  for (const key of ["montage", "boxes", "parking"] as const) {
    const boxLine = key === "boxes" ? quote.lines.find((l) => l.key === "boxes") : undefined;
    const extra = open.find((x) => x.key === key);
    if (pricedIn(quote, key)) chips.push({ key, label: boxLine ? fmt(t.boxesN, { n: boxLine.qty }) : label[key], state: "in" });
    else if (extra) chips.push({ key, label: label[key], state: "extra", extraEur: extra.totalEur });
  }
  return chips;
}

/** The price with every open add-on, or null when nothing is left to add. */
export function withAllEur(o: Pick<MarketOffer, "quote" | "totalEur">): number | null {
  const open = openExtras(o.quote);
  return open.length ? o.totalEur + open.reduce((s, x) => s + x.totalEur, 0) : null;
}
