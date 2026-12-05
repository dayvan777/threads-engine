import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/domain/funFacts";
import { getDictionary, type Dict } from "@/lib/i18n";
import { ApiError, createApi, type Api } from "~/lib/api";
import { reduce, resume, runScan, type Event, type RetryContext, type Session, type State } from "~/lib/scanMachine";
import { createSessionStore } from "~/lib/session";
import { deleteCacheFiles, uploadFrame } from "~/native/files";
import { photosToFrames, videoToFrames } from "~/native/prepareFrames";
import { getNativeDeviceId, secureStore } from "~/native/secureStore";
import { TurnstileToken } from "~/native/Turnstile";

export type ScanSource = { kind: "video"; uri: string; durationSec: number } | { kind: "photos"; uris: string[] };

type ScanStore = {
  state: State;
  locale: Locale;
  t: Dict;
  /** False until the saved session (if any) has been read; keep the splash up meanwhile. */
  ready: boolean;
  accept(): void;
  start(source: ScanSource): void;
  retry(): void;
  /** Forgets the current scan (session, retry context, temporary files) and returns to consent. */
  reset(): Promise<void>;
};

type TokenRequest = { resolve(token: string): void; reject(e: unknown): void };

const Ctx = createContext<ScanStore | null>(null);

class Cancelled extends Error {}

const sourceFiles = (s: ScanSource | undefined) => (!s ? [] : s.kind === "video" ? [s.uri] : s.uris);
const prepare = (s: ScanSource) => (s.kind === "video" ? videoToFrames(s.uri, s.durationSec) : photosToFrames(s.uris));

/**
 * Holds the scan state and drives `runScan` / `resume` with native dependencies.
 * Every run belongs to a generation; `reset()` starts a new one, so a run that is
 * still polling in the background can no longer change the state.
 */
export function ScanProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, { k: "consent" } as State);
  const [ready, setReady] = useState(false);
  const [tokenPending, setTokenPending] = useState(false);
  const sessions = useMemo(() => createSessionStore(secureStore), []);

  const gen = useRef(0);
  const busyGen = useRef(-1);
  const retryCtx = useRef<RetryContext | undefined>(undefined);
  const source = useRef<ScanSource | undefined>(undefined);
  const frames = useRef(new Set<string>());
  const token = useRef<TokenRequest | null>(null);
  const api = useRef<Promise<Api> | null>(null);

  const getApi = useCallback(() => {
    api.current ??= getNativeDeviceId()
      .then((deviceId) => createApi({ baseUrl: process.env.EXPO_PUBLIC_API_URL ?? "", deviceId, upload: uploadFrame }))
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

  const depsFor = useCallback(
    (g: number) => ({
      locale,
      save: sessions.save,
      emit: (e: Event) => {
        if (gen.current === g) dispatch(e);
      },
      sleep: (ms: number) =>
        new Promise<void>((resolve, reject) =>
          setTimeout(() => (gen.current === g ? resolve() : reject(new Cancelled())), ms),
        ),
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
        dispatch({ t: "failed", code: e instanceof ApiError ? e.code : "unknown", ...(scan ? { scan } : {}) });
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
        const made: string[] = [];
        const ctx = await runScan(
          {
            ...depsFor(g),
            api: await getApi(),
            frames: async () => {
              const uris = await prepare(src!);
              made.push(...uris);
              for (const u of uris) frames.current.add(u);
              return uris;
            },
            token: () =>
              new Promise<string>((resolve, reject) => {
                token.current = { resolve, reject };
                setTokenPending(true);
              }),
          },
          prior,
        );
        if (gen.current !== g) return void deleteFrames(made);
        retryCtx.current = ctx;
        // Frames are only kept while a retry may re-upload them.
        if (!ctx || ctx.uploaded) await deleteFrames([...made, ...(ctx?.fileUris ?? [])]);
      }, prior?.session),
    [depsFor, getApi, guarded, deleteFrames],
  );

  const runResume = useCallback(
    (saved: Session) =>
      guarded(async (g) => {
        await resume({ ...depsFor(g), api: await getApi() }, saved);
      }, saved),
    [depsFor, getApi, guarded],
  );

  useEffect(() => {
    let alive = true;
    void sessions.load().then((saved) => {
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

  const start = useCallback(
    (next: ScanSource) => {
      if (busyGen.current === gen.current) return;
      const old = source.current;
      source.current = next;
      retryCtx.current = undefined;
      const keep = new Set(sourceFiles(next));
      void deleteFrames([...frames.current]);
      void deleteCacheFiles(sourceFiles(old).filter((u) => !keep.has(u)));
      void run();
    },
    [run, deleteFrames],
  );

  const retry = useCallback(() => {
    if (state.k !== "failed") return;
    if (retryCtx.current) void run(retryCtx.current);
    else if (state.scan) void runResume(state.scan);
    else void run();
  }, [state, run, runResume]);

  const reset = useCallback(async () => {
    gen.current++;
    settleToken((r) => r.reject(new Cancelled()));
    const files = [...frames.current, ...sourceFiles(source.current)];
    frames.current.clear();
    source.current = undefined;
    retryCtx.current = undefined;
    dispatch({ t: "reset" });
    await Promise.all([sessions.clearSession().catch(() => {}), deleteCacheFiles(files)]);
  }, [sessions, settleToken]);

  const accept = useCallback(() => dispatch({ t: "accept" }), []);

  const value = useMemo<ScanStore>(
    () => ({ state, locale, t: getDictionary(locale), ready, accept, start, retry, reset }),
    [state, locale, ready, accept, start, retry, reset],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {tokenPending ? (
        <TurnstileToken
          locale={locale}
          onToken={(t) => settleToken((r) => r.resolve(t))}
          onError={(code) => settleToken((r) => r.reject(new ApiError(code, 0)))}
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
