import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { POLL_MS, bookedOffer, flowPhase, keepPolling, toRequestInput, type FlowPhase, type RequestDraft } from "@/client/festpreis";
import { getFestpreisDictionary, type FestpreisDict } from "@/lib/i18n/festpreis";
import type { MarketOffer, OffersResponse } from "~/lib/api";
import { FESTPREIS_KEY, parseRecord, recordFor, type FestpreisRecord } from "@/client/festpreisRecord";
import { secureStore } from "~/native/secureStore";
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
  /** Sends the request; throws ApiError (shown inline by the form). */
  request(draft: RequestDraft): Promise<void>;
  /** Asks for offers now (pull-to-refresh). */
  refresh(): Promise<void>;
  book(offer: MarketOffer, moveDate: string): Promise<void>;
};

const Ctx = createContext<FestpreisStore | null>(null);

/**
 * The Festpreis request of the current scan: saved in the keychain under the scan's id (survives a relaunch, a new
 * scan starts without one), the offers polled every 10 s while the app is in front until all are in or 30 minutes
 * have passed, and the booking.
 */
export function FestpreisProvider({ children }: { children: ReactNode }) {
  const { state, locale, market, demoFestpreis } = useScan();
  const scanId = state.k === "done" ? state.scan.scanId : null;
  const ft = getFestpreisDictionary(locale);
  const [record, setRecord] = useState<FestpreisRecord | null>(null);
  const [response, setResponse] = useState<OffersResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const recordRef = useRef(record);
  recordRef.current = record;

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

  const persist = useCallback((r: FestpreisRecord) => {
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
  const isBooked = !!record?.booking;
  const expected = record?.offersExpected ?? 0;

  // Poll while the app is in front: every 10 s, from each return to the foreground for at most 30 minutes.
  useEffect(() => {
    if (!requestId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    let startedAt = 0;
    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const tick = async () => {
      const res = await fetchOffers();
      if (!alive || AppState.currentState === "background") return;
      if (!isBooked && keepPolling({ startedAt, now: Date.now(), response: res, expected })) timer = setTimeout(tick, POLL_MS);
    };
    const begin = () => {
      stop();
      startedAt = Date.now();
      void tick();
    };
    begin();
    const sub = AppState.addEventListener("change", (s) => (s === "active" ? begin() : stop()));
    return () => {
      alive = false;
      stop();
      sub.remove();
    };
  }, [requestId, isBooked, expected, fetchOffers]);

  const request = useCallback(
    async (draft: RequestDraft) => {
      if (!scanId) return;
      const input = toRequestInput(draft, locale);
      const created = await market.requestQuotes(input);
      setResponse(null);
      persist(recordFor(scanId, input, created, Date.now()));
    },
    [scanId, locale, market, persist],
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
      if (r) persist({ ...r, booking: { offerId: offer.id, moveDate: b.moveDate, firm: offer.firm.name, totalEur: offer.totalEur } });
      await fetchOffers();
    },
    [market, persist, fetchOffers],
  );

  const value = useMemo<FestpreisStore>(() => {
    const fromServer = bookedOffer(response);
    const booked = fromServer?.booking
      ? { firm: fromServer.firm.name, moveDate: fromServer.booking.moveDate, totalEur: fromServer.totalEur }
      : record?.booking ? { firm: record.booking.firm, moveDate: record.booking.moveDate, totalEur: record.booking.totalEur } : null;
    const phase: FestpreisStore["phase"] = !record ? "none" : booked ? "booked" : flowPhase(response, record.offersExpected);
    return { ft, record, response, phase, booked, refreshing, request, refresh, book };
  }, [ft, record, response, refreshing, request, refresh, book]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFestpreis(): FestpreisStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFestpreis outside FestpreisProvider");
  return v;
}
