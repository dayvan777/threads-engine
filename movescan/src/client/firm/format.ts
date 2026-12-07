import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";

/** Display helpers for the firm dashboard. Times are shown in Berlin, where the firms and moves are. */
type T = Dict["firma"];
const TZ = "Europe/Berlin";

const PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", hourCycle: "h23", weekday: "short",
});
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function berlin(iso: string) {
  const p = Object.fromEntries(PARTS.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { y: +p.year!, m: +p.month!, d: +p.day!, hh: +p.hour!, mm: p.minute!, wd: WD.indexOf(p.weekday!) };
}
const dayNumber = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
/** YYYY-MM-DD (a calendar date, no time zone) → parts */
const dateParts = (isoDate: string) => {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
};

const dm = (d: number, m: number, locale: Locale, t: T) => (locale === "de" ? `${d}.${m}.` : `${d} ${t.monthsShort[m - 1]}`);

/** "Heute 9:12", "Gestern", "Fr, 5.12." */
export function receivedLabel(iso: string, nowIso: string, locale: Locale, t: T): string {
  const a = berlin(iso);
  const n = berlin(nowIso);
  const diff = dayNumber(n.y, n.m, n.d) - dayNumber(a.y, a.m, a.d);
  if (diff === 0) return `${t.inbox.today} ${a.hh}:${a.mm}`;
  if (diff === 1) return t.inbox.yesterday;
  return `${t.weekdays[a.wd]}, ${dm(a.d, a.m, locale, t)}`;
}

/** The same inside a sentence: "heute, 9:12", "gestern", "Sa, 5.12." */
export function inlineReceived(iso: string, nowIso: string, locale: Locale, t: T): string {
  const s = receivedLabel(iso, nowIso, locale, t);
  if (s.startsWith(t.inbox.today)) return `${t.inbox.today.toLowerCase()},${s.slice(t.inbox.today.length)}`;
  return s === t.inbox.yesterday ? s.toLowerCase() : s;
}

/** "15.12." / "15 Dec" for a calendar date */
export function shortDate(isoDate: string, locale: Locale, t: T): string {
  const p = dateParts(isoDate);
  return dm(p.d, p.m, locale, t);
}

/** "Fr, 19. Dez." / "Fri, 19 Dec" */
export function longDate(isoDate: string, locale: Locale, t: T): string {
  const p = dateParts(isoDate);
  return `${t.weekdays[p.wd]}, ${locale === "de" ? `${p.d}. ${t.monthsShort[p.m - 1]}` : `${p.d} ${t.monthsShort[p.m - 1]}`}`;
}

/** "Mi, 10.12., 9:12" for an instant */
export function dateTime(iso: string, locale: Locale, t: T): string {
  const a = berlin(iso);
  return `${t.weekdays[a.wd]}, ${dm(a.d, a.m, locale, t)}${locale === "de" ? "," : ""} ${a.hh}:${a.mm}`;
}

/** "15.–20. Dez.", "29. Dez.–3. Jan.", "15. Dez." (en: "15–20 Dec") */
export function windowLabel(w: { earliest: string; latest: string }, locale: Locale, t: T): string {
  const a = dateParts(w.earliest);
  const b = dateParts(w.latest);
  const mon = (m: number) => t.monthsShort[m - 1];
  if (locale === "de") {
    if (w.earliest === w.latest) return `${a.d}. ${mon(a.m)}`;
    if (a.m === b.m && a.y === b.y) return `${a.d}.–${b.d}. ${mon(b.m)}`;
    return `${a.d}. ${mon(a.m)}–${b.d}. ${mon(b.m)}`;
  }
  if (w.earliest === w.latest) return `${a.d} ${mon(a.m)}`;
  if (a.m === b.m && a.y === b.y) return `${a.d}–${b.d} ${mon(b.m)}`;
  return `${a.d} ${mon(a.m)}–${b.d} ${mon(b.m)}`;
}

/** Month name of an instant in Berlin (for "9 Scans im Dezember"). */
export const monthName = (iso: string, t: T) => t.months[berlin(iso).m - 1]!;

/** "EG", "3. OG", optionally with "ohne Aufzug" / "mit Aufzug" (never for the ground floor). */
export function floorText(floor: number, elevator: boolean, t: T, withLift = true): string {
  if (floor === 0) return t.floors.ground;
  const f = t.floors.floor.replace("{n}", String(floor));
  if (!withLift) return f;
  return (elevator ? t.floors.withLift : t.floors.withoutLift).replace("{f}", f);
}

const nf = (locale: Locale, min: number, max: number) =>
  new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: min, maximumFractionDigits: max });

/** "1.890 €" (whole euros) or "62,40 €" */
export function eur(n: number, locale: Locale): string {
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  const s = nf(locale, whole ? 0 : 2, whole ? 0 : 2).format(n);
  return locale === "de" ? `${s} €` : `€${s}`;
}

/** Volumes: "24", "7,2" */
export const m3 = (n: number, locale: Locale, digits = 1) => nf(locale, 0, digits).format(n);

const BERLIN_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
/** Today's calendar date in Berlin (YYYY-MM-DD), the earliest date an offer may name. */
export const berlinToday = (nowIso: string) => BERLIN_DAY.format(new Date(nowIso));

/** Highest total a firm can type when adjusting an offer (the API rejects more). */
export const MAX_OFFER_EUR = 1_000_000;

/**
 * The earliest move date an offer names: the start of the customer's window, or today once that has passed,
 * never after the window's end. null when the whole window lies in the past (nothing sensible to offer).
 */
export function offerEarliestDate(window: { earliest: string; latest: string }, nowIso: string): string | null {
  const today = berlinToday(nowIso);
  if (window.latest < today) return null;
  const d = window.earliest > today ? window.earliest : today;
  return d > window.latest ? window.latest : d;
}
