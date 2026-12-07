import { formatDay as formatFestpreisDay } from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import { getFestpreisDictionary } from "@/lib/i18n/festpreis";

/** What the phone remembers about the plan of one scan (stored locally, never sent). */
export type PlanNotes = {
  /** When the result first arrived on this phone (ms). */
  scannedAt: number | null;
  /** The user went through the inventory and saved it. */
  checked: boolean;
  /** The user joined the helper waitlist from this scan. */
  joined: boolean;
  /** Moving day as YYYY-MM-DD, set by the user. */
  movingDay: string | null;
};

export const EMPTY_NOTES: PlanNotes = { scannedAt: null, checked: false, joined: false, movingDay: null };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function parsePlanNotes(raw: string | null | undefined): PlanNotes {
  if (!raw) return { ...EMPTY_NOTES };
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof PlanNotes, unknown>>;
    return {
      scannedAt: typeof v.scannedAt === "number" && Number.isFinite(v.scannedAt) ? v.scannedAt : null,
      checked: v.checked === true,
      joined: v.joined === true,
      movingDay: typeof v.movingDay === "string" && ISO_DAY.test(v.movingDay) ? v.movingDay : null,
    };
  } catch {
    return { ...EMPTY_NOTES };
  }
}

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Calendar days from `now` to the YYYY-MM-DD day (0 = today, negative = past). */
export function daysUntil(isoDay: string, now: Date): number {
  const [y, m, d] = isoDay.split("-").map(Number) as [number, number, number];
  return Math.round((new Date(y, m - 1, d).getTime() - dayStart(now)) / 86_400_000);
}

export type PlanStep =
  | { key: "scanned"; state: "done"; at: number | null; rooms: number }
  | { key: "check"; state: "done" | "todo"; uncertain: number }
  | { key: "helpers"; state: "done" | "todo" }
  | { key: "day"; state: "todo" | "set" | "done"; date: string | null; daysLeft: number | null };

/**
 * "Bis zum Umzug": the scan (done), checking the inventory (done once nothing is unsure and the user went through
 * it), finding helpers (done once on the waitlist) and the moving day (set by the user, done once it has passed).
 */
export function planSteps(o: { notes: PlanNotes; rooms: number; uncertain: number; now: Date }): PlanStep[] {
  const { notes } = o;
  const left = notes.movingDay ? daysUntil(notes.movingDay, o.now) : null;
  return [
    { key: "scanned", state: "done", at: notes.scannedAt, rooms: o.rooms },
    { key: "check", state: o.uncertain === 0 && notes.checked ? "done" : "todo", uncertain: o.uncertain },
    { key: "helpers", state: notes.joined ? "done" : "todo" },
    { key: "day", state: left === null ? "todo" : left < 0 ? "done" : "set", date: notes.movingDay, daysLeft: left },
  ];
}

const tag = (l: Locale) => (l === "de" ? "de-DE" : "en-GB");

/** When the scan came in: today / yesterday with the time, otherwise the date ("6. Dez.", "20 Nov"). */
export function scanDay(at: number, now: Date, locale: Locale): { day: "today" | "yesterday" | "date"; time: string; date: string } {
  const d = new Date(at);
  const diff = Math.round((dayStart(now) - dayStart(d)) / 86_400_000);
  return {
    day: diff === 0 ? "today" : diff === 1 ? "yesterday" : "date",
    time: new Intl.DateTimeFormat(tag(locale), { hour: "2-digit", minute: "2-digit" }).format(d),
    date: new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "short" }).format(d),
  };
}

/** The moving day for display, the same formatter as the Festpreis booking: "Di, 29. Dez" / "Tue 29 Dec". */
export function formatDay(isoDay: string, locale: Locale): string {
  return formatFestpreisDay(isoDay, locale, getFestpreisDictionary(locale));
}

/** A local date as YYYY-MM-DD. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
