import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/domain/funFacts";
import { getDictionary, type Dict } from "@/lib/i18n";
import { ApiError, createApi, type Api } from "~/lib/api";
import { Cancelled, guardResumeDeps, guardRunDeps } from "~/lib/scanGuard";
import { reduce, resume, runScan, type RetryContext, type ScanDeps, type Session, type State } from "~/lib/scanMachine";
import { createSessionStore } from "~/lib/session";
import { deleteCacheFiles, sweepAppCache, uploadFrame } from "~/native/files";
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

const sourceFiles = (s: ScanSource | undefined) => (!s ? [] : s.kind === "video" ? [s.uri] : s.uris);
const prepare = (s: ScanSource) => (s.kind === "video" ? videoToFrames(s.uri, s.durationSec) : photosToFrames(s.uris));

/**
 * Holds the scan state and drives `runScan` / `resume` with native dependencies.
 * Every run belongs to a generation; `reset()` starts a new one, and `guardRunDeps` /
 * `guardResumeDeps` make an older run inert: no state change, no save, no api call, no token.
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
        const isCurrent = () => gen.current === g;
        const made: string[] = [];
        const base = await getApi();
        const api: Api = {
          ...base,
          async upload(urls, uris, onProgress) {
            await base.upload(urls, uris, onProgress);
            // Once uploaded, a retry only re-analyses: frames and the clip are not needed any more.
            void deleteFrames(uris);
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
                return uris;
              },
              token: () =>
                new Promise<string>((resolve, reject) => {
                  token.current = { resolve, reject };
                  setTokenPending(true);
                }),
            },
            isCurrent,
            deleteFrames,
          ),
          prior,
        );
        if (!isCurrent()) return void deleteFrames(made);
        retryCtx.current = ctx;
        // No scan was created: the frames are useless (a retry prepares new ones).
        if (!ctx) await deleteFrames(made);
      }, prior?.session),
    [baseDeps, getApi, guarded, deleteFrames],
  );

  const runResume = useCallback(
    (saved: Session) =>
      guarded(async (g) => {
        await resume(guardResumeDeps(baseDeps(await getApi()), () => gen.current === g), saved);
      }, saved),
    [baseDeps, getApi, guarded],
  );

  useEffect(() => {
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
