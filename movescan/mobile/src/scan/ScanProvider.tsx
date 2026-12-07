import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { Linking, Platform } from "react-native";
import type { WaitlistInput } from "@/domain/forms";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { getDictionary, type Dict } from "@/lib/i18n";
import { ApiError, createApi, type Api } from "~/lib/api";
import { ConfigError, apiBaseUrl } from "~/lib/config";
import { createConsentGrants, type ConsentKind } from "~/lib/consentGrant";
import type { DemoMarket, MarketApi } from "~/lib/demoMarket";
import type { FestpreisRecord } from "@/client/festpreisRecord";
import { scanLocaleOf } from "@/client/festpreis";
import { frameRoomsForVideo, type RoomMark } from "~/lib/frameRooms";
import { previewFrames, type Frame } from "~/lib/progress";
import { Cancelled, guardApiCalls, guardResumeDeps, guardRunDeps } from "~/lib/scanGuard";
import { reduce, resume, retryContextFor, runScan, type RetryContext, type ScanDeps, type Session, type State } from "~/lib/scanMachine";
import { createSessionStore } from "~/lib/session";
import { deleteCacheFiles, sweepAppCache, uploadFrame } from "~/native/files";
import { photosToFrames, videoToFrames } from "~/native/prepareFrames";
import { getNativeDeviceId, secureStore } from "~/native/secureStore";
import { TurnstileToken } from "~/native/Turnstile";

/**
 * What the user captured. `rooms`: the room chips tapped while filming (a timeline over the clip), or for photos
 * the room picked for each photo (null where none).
 */
export type ScanSource =
  | { kind: "video"; uri: string; durationSec: number; rooms?: RoomMark[] }
  | { kind: "photos"; uris: string[]; rooms?: (string | null)[] };

type ScanStore = {
  state: State;
  locale: Locale;
  t: Dict;
  /** False until the saved session (if any) has been read; keep the splash up meanwhile. */
  ready: boolean;
  accept(): void;
  start(source: ScanSource): void;
  retry(): void;
  /** Called by the consent sheet once the user agreed to upload `kind`. */
  grantConsent(kind: ConsentKind): void;
  /** True once per grant: the screen that uploads takes it. A URL alone never grants. */
  takeConsent(kind: ConsentKind): boolean;
  /** Forgets the current scan (session, retry context, temporary files) and returns to consent. */
  reset(): Promise<void>;
  /** This scan's frames (at most 30, each with its number) for the analysing screen. Empty after a relaunch and once the result is in. */
  previews: Frame[];
  /** How many frames this scan analyses (0 when unknown, e.g. after a relaunch). */
  frameCount: number;
  /** The room tagged for each frame (null where none); empty when unknown. */
  frameRooms: (string | null)[];
  /** Saves an edited inventory; the result then shows the server's totals. */
  saveItems(items: Item[]): Promise<void>;
  /** Where to send the result of a queued scan. */
  notifyEmail(email: string): Promise<void>;
  /** Counts a share of the current result (fire and forget). */
  share(): void;
  joinWaitlist(values: WaitlistInput): Promise<void>;
  /** The Festpreis endpoints for the current scan (the demo build: the offline demo market). */
  market: MarketApi;
  /** Demo build only: the Festpreis request a `?demo=waiting|offers|booked` screen starts with. */
  demoFestpreis: FestpreisRecord | null;
};

/** Web demo build only (EXPO_PUBLIC_DEMO=1): screens open on sample data, nothing reaches the server. */
const DEMO = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1";
const DEMO_FRAME_COUNT = 24;

// Say it once, loudly, at startup: without the API URL every scan fails with "config".
if (!DEMO) {
  try {
    apiBaseUrl();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
  }
}
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** `scan`: closing the check abandons the scan; `form`: it only rejects the request with `Cancelled`. */
type TokenRequest = { resolve(token: string): void; reject(e: unknown): void; purpose: "scan" | "form" };

const Ctx = createContext<ScanStore | null>(null);

const sourceFiles = (s: ScanSource | undefined) => (!s ? [] : s.kind === "video" ? [s.uri] : s.uris);
const prepare = (s: ScanSource) => (s.kind === "video" ? videoToFrames(s.uri, s.durationSec) : photosToFrames(s.uris));
/** One room (or null) per frame the source gives: the timeline at each frame's timestamp, or each photo's pick. */
const roomsOf = (s: ScanSource, count: number): (string | null)[] => {
  const rooms = s.kind === "video" ? (s.rooms ? frameRoomsForVideo(s.rooms, s.durationSec) : []) : (s.rooms ?? []);
  return Array.from({ length: count }, (_, i) => rooms[i] ?? null);
};

/**
 * Holds the scan state and drives `runScan` / `resume` with native dependencies.
 * Every run belongs to a generation; `reset()` starts a new one, and `guardRunDeps` /
 * `guardResumeDeps` make an older run inert: no state change, no save, no api call, no token.
 */
export function ScanProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, { k: "consent" } as State);
  const [ready, setReady] = useState(false);
  const [tokenPending, setTokenPending] = useState(false);
  const [tokenKey, setTokenKey] = useState(0);
  const [previews, setPreviews] = useState<Frame[]>([]);
  const [frameCount, setFrameCount] = useState(0);
  const [frameRooms, setFrameRooms] = useState<(string | null)[]>([]);
  const sessions = useMemo(() => createSessionStore(secureStore), []);
  const consents = useRef(createConsentGrants()).current;
  const stateRef = useRef(state);
  stateRef.current = state;

  const gen = useRef(0);
  const busyGen = useRef(-1);
  const retryCtx = useRef<RetryContext | undefined>(undefined);
  const source = useRef<ScanSource | undefined>(undefined);
  const frames = useRef(new Set<string>());
  const token = useRef<TokenRequest | null>(null);
  const api = useRef<Promise<Api> | null>(null);
  /** Frames kept after upload for the progress screen and the result (a subset of `frames`). */
  const kept = useRef(new Set<string>());
  const shown = useRef<Frame[]>([]);
  const demoMarket = useRef<DemoMarket | null>(null);
  const [demoFestpreis, setDemoFestpreis] = useState<FestpreisRecord | null>(null);

  /** What the screens show and what is kept from deletion, always the same frames. */
  const showFrames = useCallback((list: Frame[]) => {
    shown.current = list;
    kept.current = new Set(list.map((f) => f.uri));
    setPreviews(list);
  }, []);

  const getApi = useCallback(() => {
    api.current ??= Promise.resolve()
      .then(async () => {
        const baseUrl = apiBaseUrl(); // throws ConfigError when the build has no API URL
        return createApi({ baseUrl, deviceId: await getNativeDeviceId(), upload: uploadFrame });
      })
      .catch((e: unknown) => {
        api.current = null; // try the keychain again next time
        throw e;
      });
    return api.current;
  }, []);

  const deleteFrames = useCallback(async (uris: readonly string[]) => {
    for (const u of uris) frames.current.delete(u);
    await deleteCacheFiles(uris);
  }, []);

  const settleToken = useCallback((settle: (r: TokenRequest) => void) => {
    const r = token.current;
    token.current = null;
    setTokenPending(false);
    if (r) settle(r);
  }, []);

  /** One Turnstile token at a time; the widget is mounted only while a request is open. */
  const requestToken = useCallback(
    (purpose: TokenRequest["purpose"]) =>
      new Promise<string>((resolve, reject) => {
        if (token.current) return reject(new ApiError("captcha", 0));
        token.current = { resolve, reject, purpose };
        setTokenKey((k) => k + 1);
        setTokenPending(true);
      }),
    [],
  );

  const forgetPreviews = useCallback(() => {
    showFrames([]);
    setFrameCount(0);
    setFrameRooms([]);
  }, [showFrames]);

  /** The progress screen is done with the previews: delete them. */
  const dropPreviews = useCallback(() => {
    const uris = [...kept.current];
    if (!uris.length) return;
    forgetPreviews();
    void deleteFrames(uris);
  }, [deleteFrames, forgetPreviews]);

  const baseDeps = useCallback(
    (api: Api): ScanDeps => ({
      api,
      locale,
      save: sessions.save,
      emit: dispatch,
      sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    }),
    [locale, sessions],
  );

  /** Shared bookkeeping for a run or resume: one at a time per generation, unexpected errors become "failed". */
  const guarded = useCallback(async (body: (g: number) => Promise<void>, scan?: Session) => {
    const g = gen.current;
    if (busyGen.current === g) return;
    busyGen.current = g;
    try {
      await body(g);
    } catch (e) {
      if (gen.current === g && !(e instanceof Cancelled)) {
        const code = e instanceof ApiError ? e.code : e instanceof ConfigError ? "config" : "unknown";
        dispatch({ t: "failed", code, ...(scan ? { scan } : {}) });
      }
    } finally {
      if (busyGen.current === g) busyGen.current = -1;
    }
  }, []);

  const run = useCallback(
    (prior?: RetryContext) =>
      guarded(async (g) => {
        const src = source.current;
        if (!src && !prior) return;
        const isCurrent = () => gen.current === g;
        const made: string[] = [];
        const base = await getApi();
        const api: Api = {
          ...base,
          async upload(urls, uris, onProgress) {
            await base.upload(urls, uris, onProgress);
            // Once uploaded, a retry only re-analyses: frames (but the progress previews) and the clip can go.
            void deleteFrames(uris.filter((u) => !kept.current.has(u)));
            void deleteCacheFiles(sourceFiles(src));
            if (source.current === src) source.current = undefined;
          },
        };
        const ctx = await runScan(
          guardRunDeps(
            {
              ...baseDeps(api),
              frames: async () => {
                const uris = await prepare(src!);
                made.push(...uris);
                for (const u of uris) frames.current.add(u);
                if (isCurrent()) {
                  showFrames(previewFrames(uris));
                  setFrameCount(uris.length);
                  setFrameRooms(roomsOf(src!, uris.length));
                }
                return uris;
              },
              rooms: (count) => roomsOf(src!, count),
              token: () => requestToken("scan"),
            },
            isCurrent,
            deleteFrames,
          ),
          prior,
        );
        if (!isCurrent()) return void deleteFrames(made);
        retryCtx.current = ctx;
        // No scan to continue (none created, or its upload URLs were refused): the frames are useless,
        // a retry prepares new ones.
        if (!ctx) {
          forgetPreviews();
          await deleteFrames([...made, ...(prior?.fileUris ?? [])]);
        }
      }, prior?.session),
    [baseDeps, getApi, guarded, deleteFrames, forgetPreviews, requestToken, showFrames],
  );

  const runResume = useCallback(
    (saved: Session) =>
      guarded(async (g) => {
        await resume(guardResumeDeps(baseDeps(await getApi()), () => gen.current === g), saved);
      }, saved),
    [baseDeps, getApi, guarded],
  );

  // Demo build only: open the screen named in ?demo= on sample data.
  useEffect(() => {
    let alive = true;
    if (DEMO) {
      // Constant-folded away unless this is the web demo build, so the demo data is not in the app bundle.
      const demo = require("~/lib/demo") as typeof import("~/lib/demo");
      const { demoFrames } = require("~/demo/frames") as typeof import("~/demo/frames");
      void Linking.getInitialURL().then((url) => {
        if (!alive) return;
        const kind = demo.demoKind(url ?? null);
        if (kind && kind !== "queued" && kind !== "capture") {
          const stills = demoFrames();
          showFrames(Array.from({ length: DEMO_FRAME_COUNT }, (_, i) => ({ uri: stills[i % stills.length]!, n: i + 1 })));
          setFrameCount(DEMO_FRAME_COUNT);
          setFrameRooms(demo.demoFrameRooms(locale, DEMO_FRAME_COUNT));
        }
        if (kind) {
          const event = demo.demoEvent(kind, locale);
          if (demo.isFestpreisDemo(kind) && event.t === "done") {
            setDemoFestpreis(getDemoMarket().seed(kind, event.scan.scanId, event.result));
          }
          dispatch(event);
        }
        setReady(true);
      });
    }
    return () => {
      alive = false;
    };
  }, [locale, showFrames]);

  useEffect(() => {
    if (DEMO) return;
    let alive = true;
    // Nothing runs yet, so leftovers from a launch that was killed mid-scan can go; a resume needs no local files.
    void Promise.all([sessions.load(), sweepAppCache().catch(() => {})]).then(([saved]) => {
      if (!alive) return;
      if (saved) {
        dispatch({ t: "analyzing", scan: saved }); // shown until the server says where the scan stands
        void runResume(saved);
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [sessions, runResume]);

  // Previews are kept through a failure (an upload retry needs those frames, the failed screen shows them);
  // a queued scan or a result ends them (the result shows objects, not frames).
  useEffect(() => {
    if (DEMO) return;
    if (state.k === "queued" || state.k === "done") dropPreviews();
  }, [state.k, dropPreviews]);

  const start = useCallback(
    (next: ScanSource) => {
      if (busyGen.current === gen.current) return;
      const old = source.current;
      source.current = next;
      retryCtx.current = undefined;
      const keep = new Set(sourceFiles(next));
      forgetPreviews();
      void deleteFrames([...frames.current]);
      void deleteCacheFiles(sourceFiles(old).filter((u) => !keep.has(u)));
      void run();
    },
    [run, deleteFrames, forgetPreviews],
  );

  const retry = useCallback(() => {
    if (state.k !== "failed") return;
    // A failed scan restored after a relaunch has no context in memory: it is analysed again.
    void run(retryContextFor(retryCtx.current, state));
  }, [state, run]);

  const reset = useCallback(async () => {
    gen.current++;
    consents.clear();
    settleToken((r) => r.reject(new Cancelled()));
    const files = [...frames.current, ...sourceFiles(source.current)];
    frames.current.clear();
    forgetPreviews();
    source.current = undefined;
    retryCtx.current = undefined;
    dispatch({ t: "reset" });
    await Promise.all([sessions.clearSession().catch(() => {}), deleteCacheFiles(files)]);
  }, [sessions, settleToken, forgetPreviews, consents]);

  /** The user closed the interactive Turnstile check: a scan is abandoned (back to the start), a form just stops. */
  const cancelToken = useCallback(() => {
    if (token.current?.purpose === "scan") void reset();
    else settleToken((r) => r.reject(new Cancelled()));
  }, [reset, settleToken]);

  const accept = useCallback(() => dispatch({ t: "accept" }), []);

  /** One call on the current scan; refused with `Cancelled` once the user has started over. */
  const onScan = useCallback(
    async <T,>(call: (api: Api, scan: Session) => Promise<T>): Promise<T> => {
      const s = stateRef.current;
      if (!("scan" in s) || !s.scan) throw new ApiError("not_found", 0);
      const g = gen.current;
      return call(guardApiCalls(await getApi(), () => gen.current === g), s.scan);
    },
    [getApi],
  );

  const saveItems = useCallback(
    async (items: Item[]) => {
      const s = stateRef.current;
      if (s.k !== "done") return;
      if (DEMO) {
        await pause(400);
        const totals = computeTotals(items);
        const priceGuide = s.result.priceGuide ? priceGuideDE(totals) : undefined;
        return dispatch({ t: "done", scan: s.scan, result: { status: "done", items, totals, ...(priceGuide ? { priceGuide } : {}) } });
      }
      const r = await onScan((api, scan) => api.saveItems(scan.scanId, scan.editToken, items));
      dispatch({ t: "done", scan: s.scan, result: { status: "done", ...r } });
    },
    [onScan],
  );

  const notifyEmail = useCallback(
    async (email: string) => {
      if (DEMO) return pause(400);
      await onScan((api, scan) => api.notifyEmail(scan.scanId, scan.editToken, email));
    },
    [onScan],
  );

  const share = useCallback(() => {
    if (DEMO) return;
    onScan((api, scan) => api.share(scan.scanId)).catch(() => {});
  }, [onScan]);

  const joinWaitlist = useCallback(
    async (values: WaitlistInput) => {
      if (DEMO) return pause(400);
      // The API first: a build without an API URL fails here (ConfigError) before asking for a captcha.
      const client = await getApi();
      const turnstileToken = await requestToken("form");
      await client.waitlist({ ...values, turnstileToken });
    },
    [getApi, requestToken],
  );

  /** Demo build only: the sample flat priced by the three demo firms, in memory. */
  const getDemoMarket = useCallback((): DemoMarket => {
    if (!demoMarket.current) {
      const { createDemoMarket } = require("~/lib/demoMarket") as typeof import("~/lib/demoMarket");
      demoMarket.current = createDemoMarket({
        scan: () => {
          const s = stateRef.current;
          return s.k === "done" ? { items: s.result.items, totals: s.result.totals } : null;
        },
      });
    }
    return demoMarket.current;
  }, []);

  const market = useMemo<MarketApi>(
    () =>
      DEMO
        ? {
            requestQuotes: async (input) => (await pause(600), getDemoMarket().api.requestQuotes(input)),
            latest: async () => getDemoMarket().api.latest(),
            offers: async (id) => (await pause(250), getDemoMarket().api.offers(id)),
            book: async (offerId, date, totalCents) => (await pause(600), getDemoMarket().api.book(offerId, date, totalCents)),
            withdraw: async (id) => (await pause(400), getDemoMarket().api.withdraw(id)),
            scanLocale: async () => locale,
          }
        : {
            requestQuotes: (input) => onScan((api, scan) => api.requestQuotes(scan.scanId, scan.editToken, input)),
            latest: () => onScan((api, scan) => api.latestRequest(scan.scanId, scan.editToken)).then((r) => r.request),
            offers: (id) => onScan((api, scan) => api.offers(id, scan.editToken)),
            book: (offerId, date, totalCents) => onScan((api, scan) => api.book(offerId, scan.editToken, date, totalCents)),
            withdraw: (id) => onScan((api, scan) => api.withdraw(id, scan.editToken)).then(() => undefined),
            // The scan keeps the language it was made in, also after the app's language changed.
            scanLocale: () => onScan((api, scan) => api.get(scan.scanId, scan.editToken)).then((r) => scanLocaleOf(r, locale)),
          },
    [getDemoMarket, onScan, locale],
  );

  const value = useMemo<ScanStore>(
    () => ({
      state, locale, t: getDictionary(locale), ready, accept, start, retry, reset, grantConsent: consents.grant, takeConsent: consents.take,
      previews, frameCount, frameRooms, saveItems, notifyEmail, share, joinWaitlist, market, demoFestpreis,
    }),
    [state, locale, ready, accept, start, retry, reset, consents, previews, frameCount, frameRooms, saveItems, notifyEmail, share, joinWaitlist, market, demoFestpreis],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {tokenPending ? (
        <TurnstileToken
          key={tokenKey}
          locale={locale}
          onToken={(t) => settleToken((r) => r.resolve(t))}
          onError={(code) => settleToken((r) => r.reject(new ApiError(code, 0)))}
          onCancel={cancelToken}
        />
      ) : null}
    </Ctx.Provider>
  );
}

export function useScan(): ScanStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useScan outside ScanProvider");
  return v;
}
