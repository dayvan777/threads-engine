import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import {
  POLL_MS, bookedView, draftFromRecord, flowPhase, keepPolling, movingDayFor, toRequestInput, todayBerlin,
  type BookedView, type FlowPhase, type RequestDraft,
} from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import { getFestpreisDictionary, type FestpreisDict } from "@/lib/i18n/festpreis";
import { ApiError, type MarketOffer, type OffersResponse } from "~/lib/api";
import { FESTPREIS_KEY, festpreisKey, parseRecord, recordFor, recordFromSummary, type FestpreisRecord } from "@/client/festpreisRecord";
import { secureStore } from "~/native/secureStore";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";

const DEMO = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1";

/** Thrown by `book` when the offer changed under the sheet (409): the offers were reloaded, the sheet should close. */
export class OfferChangedError extends Error {
  constructor() {
    super("offer_changed");
    this.name = "OfferChangedError";
  }
}

type FestpreisStore = {
  ft: FestpreisDict;
  /** The request of the current scan, null before one is sent. */
  record: FestpreisRecord | null;
  response: OffersResponse | null;
  /** "none": no request yet (the card offers one). */
  phase: FlowPhase | "none";
  /** The booking, from the server or (offline) from the saved booking: asked for, confirmed or cancelled by the firm. */
  booked: BookedView | null;
  /** A new request is possible now (none yet, nobody asked, nothing left open, or the firm cancelled). */
  canRequest: boolean;
  /** The request is open and can be withdrawn. */
  canWithdraw: boolean;
  /** The form's start: empty, or the last request's addresses and window when asking again. */
  initialDraft(today: string): RequestDraft | null;
  /** A short line for the offers screen (an offer changed while booking); cleared when read again. */
  notice: string;
  clearNotice(): void;
  refreshing: boolean;
  /** The language the scan was made in: the consent text shown and sent is this language's text. */
  consentLocale: Locale;
  /** Sends the request (throws NoConsentError without consent, ApiError from the server; the form shows both). */
  request(draft: RequestDraft): Promise<void>;
  /** Asks for offers now (pull-to-refresh). */
  refresh(): Promise<void>;
  /** Asks for the booking at the shown price; throws OfferChangedError when the offer changed (offers reloaded). */
  book(offer: MarketOffer, moveDate: string): Promise<void>;
  /** Withdraws the open request; the device forgets it. */
  withdraw(): Promise<void>;
};

const Ctx = createContext<FestpreisStore | null>(null);

/** One keychain entry per scan; a record under the old shared key is moved over once. */
async function loadRecord(scanId: string): Promise<FestpreisRecord | null> {
  const own = parseRecord(await secureStore.get(festpreisKey(scanId)));
  if (own?.scanId === scanId) return own;
  const legacy = parseRecord(await secureStore.get(FESTPREIS_KEY));
  if (legacy?.scanId !== scanId) return null;
  await secureStore.set(festpreisKey(scanId), JSON.stringify(legacy));
  await secureStore.set(FESTPREIS_KEY, "");
  return legacy;
}

/**
 * The Festpreis request of the current scan: saved in the keychain under the scan's id (survives a relaunch, a new
 * scan starts without one; without a saved record the server's copy of the scan's request is picked up), the offers
 * polled every 10 s while the app is in front until all are in or 30 minutes after the request, then the booking until
 * the firm answers. While a booking stands, its day is the plan's moving day (kept in sync here only).
 */
export function FestpreisProvider({ children }: { children: ReactNode }) {
  const { state, locale, market, demoFestpreis } = useScan();
  const plan = usePlan();
  const scanId = state.k === "done" ? state.scan.scanId : null;
  const ft = getFestpreisDictionary(locale);
  const [record, setRecord] = useState<FestpreisRecord | null>(null);
  const [response, setResponse] = useState<OffersResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const [pollRun, setPollRun] = useState(0);
  const [scanLocale, setScanLocale] = useState<{ scanId: string; locale: Locale } | null>(null);
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  const persist = useCallback((r: FestpreisRecord) => {
    recordRef.current = r;
    setRecord(r);
    if (!DEMO) void secureStore.set(festpreisKey(r.scanId), JSON.stringify(r)).catch(() => {});
  }, []);

  useEffect(() => {
    setResponse(null);
    setNotice("");
    if (!scanId) return setRecord(null);
    if (DEMO) return setRecord(demoFestpreis?.scanId === scanId ? demoFestpreis : null);
    let alive = true;
    loadRecord(scanId)
      .catch(() => null)
      .then(async (saved) => {
        if (!alive) return;
        setRecord(saved);
        if (saved) return;
        // nothing in the keychain: the server knows the scan's request (only while its addresses are still there)
        const r = recordFromSummary(scanId, await market.latest().catch(() => null));
        if (alive && r && !recordRef.current) persist(r);
      });
    return () => {
      alive = false;
    };
  }, [scanId, demoFestpreis, market, persist]);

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
  const expected = record?.offersExpected ?? 0;

  // Poll while the app is in front, every 10 s: for offers until 30 minutes after the request, for a booking until
  // the firm answers (30 minutes from coming to the front). Each return to the foreground asks once; `run` makes a
  // tick that was in flight when the app left (or came back) end without a second loop.
  useEffect(() => {
    if (!requestId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let run = 0;
    let openedAt = Date.now();
    const stop = () => {
      run++;
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const tick = async (mine: number) => {
      const res = await fetchOffers();
      if (mine !== run || AppState.currentState === "background") return;
      if (keepPolling({ startedAt: requestedAt, openedAt, now: Date.now(), response: res, expected })) {
        timer = setTimeout(() => void tick(mine), POLL_MS);
      }
    };
    const begin = () => {
      stop();
      openedAt = Date.now();
      void tick(run);
    };
    begin();
    const sub = AppState.addEventListener("change", (s) => (s === "active" ? begin() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [requestId, requestedAt, expected, fetchOffers, pollRun]);

  const request = useCallback(
    async (draft: RequestDraft) => {
      if (!scanId) return;
      const input = toRequestInput(draft, consentLocale); // throws without consent: nothing is sent
      const created = await market.requestQuotes(input);
      setResponse(null);
      setNotice("");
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
      let b;
      try {
        b = await market.book(offer.id, moveDate, offer.totalCents);
      } catch (e) {
        if (!(e instanceof ApiError && e.code === "conflict")) throw e;
        // the price changed or the offer is gone: show the offers as they are now
        await fetchOffers();
        setNotice(ft.offers.changed);
        throw new OfferChangedError();
      }
      const r = recordRef.current;
      // The day the server booked, not the one asked for.
      if (r) persist({ ...r, booking: { offerId: offer.id, moveDate: b.moveDate, firm: offer.firm.name, totalEur: offer.totalEur } });
      await fetchOffers();
      setPollRun((n) => n + 1); // wait for the firm's answer
    },
    [market, persist, fetchOffers, ft],
  );

  const withdraw = useCallback(async () => {
    const r = recordRef.current;
    if (!r) return;
    await market.withdraw(r.requestId);
    recordRef.current = null;
    setRecord(null);
    setResponse(null);
    setNotice("");
    if (!DEMO) void secureStore.set(festpreisKey(r.scanId), "").catch(() => {});
  }, [market]);

  const clearNotice = useCallback(() => setNotice(""), []);

  const booked = useMemo(() => bookedView(response, record?.booking ?? null), [response, record]);

  // The one place the plan learns the booked day: after booking, after a relaunch (keychain), from the server's read
  // and in the demo seed alike. A booking the firm cancelled no longer sets it.
  const { ready: planReady, notes, update: updatePlan } = plan;
  const bookedDay = booked && booked.status !== "cancelled" ? booked.moveDate : null;
  useEffect(() => {
    if (!planReady) return;
    const day = movingDayFor(notes.movingDay, bookedDay);
    if (day) updatePlan({ movingDay: day });
  }, [planReady, notes.movingDay, bookedDay, updatePlan]);

  const value = useMemo<FestpreisStore>(() => {
    const phase: FestpreisStore["phase"] = !record ? "none" : booked ? "booked" : flowPhase(response, record.offersExpected);
    const canRequest = phase === "none" || phase === "empty" || phase === "ended" || booked?.status === "cancelled";
    const canWithdraw = !!record && response?.requestStatus === "open" && !booked;
    const initialDraft = (today: string) => (record && canRequest ? draftFromRecord(record, today) : null);
    return {
      ft, record, response, phase, booked, canRequest, canWithdraw, initialDraft, notice, clearNotice, refreshing, consentLocale,
      request, refresh, book, withdraw,
    };
  }, [ft, record, response, booked, notice, clearNotice, refreshing, consentLocale, request, refresh, book, withdraw]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFestpreis(): FestpreisStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFestpreis outside FestpreisProvider");
  return v;
}
