import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { POLL_MS, bookedOffer, flowPhase, keepPolling, movingDayFor, toRequestInput, type FlowPhase, type RequestDraft } from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import { getFestpreisDictionary, type FestpreisDict } from "@/lib/i18n/festpreis";
import type { MarketOffer, OffersResponse } from "~/lib/api";
import { FESTPREIS_KEY, parseRecord, recordFor, type FestpreisRecord } from "@/client/festpreisRecord";
import { secureStore } from "~/native/secureStore";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";

const DEMO = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1";

type FestpreisStore = {
  ft: FestpreisDict;
  /** The request of the current scan, null before one is sent. */
  record: FestpreisRecord | null;
  response: OffersResponse | null;
  /** "none": no request yet (the card offers one). */
  phase: FlowPhase | "none";
  /** The booked offer, from the server or (offline) from the saved booking. */
  booked: { firm: string; moveDate: string; totalEur: number } | null;
  refreshing: boolean;
  /** The language the scan was made in: the consent text shown and sent is this language's text. */
  consentLocale: Locale;
  /** Sends the request (throws NoConsentError without consent, ApiError from the server; the form shows both). */
  request(draft: RequestDraft): Promise<void>;
  /** Asks for offers now (pull-to-refresh). */
  refresh(): Promise<void>;
  book(offer: MarketOffer, moveDate: string): Promise<void>;
};

const Ctx = createContext<FestpreisStore | null>(null);

/**
 * The Festpreis request of the current scan: saved in the keychain under the scan's id (survives a relaunch, a new
 * scan starts without one), the offers polled every 10 s while the app is in front until all are in or 30 minutes
 * after the request, and the booking. Once booked, the booked day is the plan's moving day (kept in sync here only).
 */
export function FestpreisProvider({ children }: { children: ReactNode }) {
  const { state, locale, market, demoFestpreis } = useScan();
  const plan = usePlan();
  const scanId = state.k === "done" ? state.scan.scanId : null;
  const ft = getFestpreisDictionary(locale);
  const [record, setRecord] = useState<FestpreisRecord | null>(null);
  const [response, setResponse] = useState<OffersResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [scanLocale, setScanLocale] = useState<{ scanId: string; locale: Locale } | null>(null);
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  useEffect(() => {
    setResponse(null);
    if (!scanId) return setRecord(null);
    if (DEMO) return setRecord(demoFestpreis?.scanId === scanId ? demoFestpreis : null);
    let alive = true;
    secureStore.get(FESTPREIS_KEY).then(
      (raw) => {
        if (!alive) return;
        const saved = parseRecord(raw);
        setRecord(saved?.scanId === scanId ? saved : null);
      },
      () => alive && setRecord(null),
    );
    return () => {
      alive = false;
    };
  }, [scanId, demoFestpreis]);

  // The scan's own language, asked once per scan before a request can go out.
  useEffect(() => {
    if (!scanId) return;
    let alive = true;
    market.scanLocale().then(
      (l) => alive && setScanLocale({ scanId, locale: l }),
      () => {}, // offline: the app's language until the next try
    );
    return () => {
      alive = false;
    };
  }, [scanId, market]);
  const consentLocale = scanLocale?.scanId === scanId ? scanLocale.locale : locale;

  const persist = useCallback((r: FestpreisRecord) => {
    recordRef.current = r;
    setRecord(r);
    if (!DEMO) void secureStore.set(FESTPREIS_KEY, JSON.stringify(r)).catch(() => {});
  }, []);

  const fetchOffers = useCallback(async (): Promise<OffersResponse | null> => {
    const r = recordRef.current;
    if (!r) return null;
    try {
      const res = await market.offers(r.requestId);
      if (recordRef.current?.requestId !== r.requestId) return null;
      setResponse(res);
      return res;
    } catch {
      return null; // offline or the scan was abandoned: keep what is shown, try again on the next tick
    }
  }, [market]);

  const requestId = record?.requestId;
  const requestedAt = record?.requestedAt ?? 0;
  const isBooked = !!record?.booking;
  const expected = record?.offersExpected ?? 0;

  // Poll while the app is in front, every 10 s, until 30 minutes after the request. Each return to the foreground
  // asks once; `run` makes a tick that was in flight when the app left (or came back) end without a second loop.
  useEffect(() => {
    if (!requestId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let run = 0;
    const stop = () => {
      run++;
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const tick = async (mine: number) => {
      const res = await fetchOffers();
      if (mine !== run || AppState.currentState === "background") return;
      if (!isBooked && keepPolling({ startedAt: requestedAt, now: Date.now(), response: res, expected })) {
        timer = setTimeout(() => void tick(mine), POLL_MS);
      }
    };
    const begin = () => {
      stop();
      void tick(run);
    };
    begin();
    const sub = AppState.addEventListener("change", (s) => (s === "active" ? begin() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [requestId, requestedAt, isBooked, expected, fetchOffers]);

  const request = useCallback(
    async (draft: RequestDraft) => {
      if (!scanId) return;
      const input = toRequestInput(draft, consentLocale); // throws without consent: nothing is sent
      const created = await market.requestQuotes(input);
      setResponse(null);
      persist(recordFor(scanId, input, created, Date.now()));
    },
    [scanId, consentLocale, market, persist],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchOffers();
    } finally {
      setRefreshing(false);
    }
  }, [fetchOffers]);

  const book = useCallback(
    async (offer: MarketOffer, moveDate: string) => {
      const b = await market.book(offer.id, moveDate);
      const r = recordRef.current;
      // The day the server booked, not the one asked for.
      if (r) persist({ ...r, booking: { offerId: offer.id, moveDate: b.moveDate, firm: offer.firm.name, totalEur: offer.totalEur } });
      await fetchOffers();
    },
    [market, persist, fetchOffers],
  );

  const booked = useMemo(() => {
    const fromServer = bookedOffer(response);
    if (fromServer?.booking) return { firm: fromServer.firm.name, moveDate: fromServer.booking.moveDate, totalEur: fromServer.totalEur };
    return record?.booking ? { firm: record.booking.firm, moveDate: record.booking.moveDate, totalEur: record.booking.totalEur } : null;
  }, [response, record]);

  // The one place the plan learns the booked day: after booking, after a relaunch (keychain), from the server's read
  // and in the demo seed alike.
  const { ready: planReady, notes, update: updatePlan } = plan;
  const bookedDay = booked?.moveDate ?? null;
  useEffect(() => {
    if (!planReady) return;
    const day = movingDayFor(notes.movingDay, bookedDay);
    if (day) updatePlan({ movingDay: day });
  }, [planReady, notes.movingDay, bookedDay, updatePlan]);

  const value = useMemo<FestpreisStore>(() => {
    const phase: FestpreisStore["phase"] = !record ? "none" : booked ? "booked" : flowPhase(response, record.offersExpected);
    return { ft, record, response, phase, booked, refreshing, consentLocale, request, refresh, book };
  }, [ft, record, response, booked, refreshing, consentLocale, request, refresh, book]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFestpreis(): FestpreisStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFestpreis outside FestpreisProvider");
  return v;
}
