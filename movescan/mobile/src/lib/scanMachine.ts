import type { Api, Outcome } from "~/lib/api";
import { ApiError } from "~/lib/api";
import type { Locale } from "@/domain/funFacts";
import { roomsPayload } from "~/lib/frameRooms";

export type Session = { scanId: string; editToken: string; shareSlug: string };
export type Done = Extract<Outcome, { status: "done" }>;

export type State =
  | { k: "consent" } | { k: "capture" }
  | { k: "preparing" } | { k: "uploading"; done: number; total: number }
  | { k: "analyzing"; scan: Session } | { k: "queued"; scan: Session }
  | { k: "done"; scan: Session; result: Done } | { k: "failed"; code: string; scan?: Session };

export type Event =
  | { t: "reset" } // back to consent (new scan)
  | { t: "accept" } // consent given -> capture
  | { t: "preparing" }
  | { t: "uploading"; done: number; total: number }
  | { t: "analyzing"; scan: Session }
  | { t: "queued"; scan: Session }
  | { t: "done"; scan: Session; result: Done }
  | { t: "failed"; code: string; scan?: Session };

export function reduce(s: State, e: Event): State {
  switch (e.t) {
    case "reset": return { k: "consent" };
    case "accept": return s.k === "consent" ? { k: "capture" } : s;
    case "preparing": return { k: "preparing" };
    case "uploading": return { k: "uploading", done: e.done, total: e.total };
    case "analyzing": return { k: "analyzing", scan: e.scan };
    case "queued": return { k: "queued", scan: e.scan };
    case "done": return { k: "done", scan: e.scan, result: e.result };
    case "failed": return { k: "failed", code: e.code, ...(e.scan ? { scan: e.scan } : {}) };
  }
}

export const POLL_INTERVAL_MS = 3000;
export const POLL_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_POLLS = POLL_TIMEOUT_MS / POLL_INTERVAL_MS;

/**
 * What a failed run knows, so a retry continues instead of creating a second scan.
 * Pass it back as `runScan(deps, prior)`; `uploaded` skips straight to analysing.
 */
export type RetryContext = { session: Session; uploadUrls: string[]; fileUris: string[]; uploaded: boolean };

/**
 * What `retry()` continues from: the failed run's own context, or, for a failed scan restored after a
 * relaunch (no context in memory), a re-analysis of that scan. Analyse is safe to repeat: the server
 * answers with the scan's current state when it is already analysing or done.
 */
export function retryContextFor(ctx: RetryContext | undefined, state: State): RetryContext | undefined {
  if (ctx) return ctx;
  if (state.k === "failed" && state.scan) return { session: state.scan, uploadUrls: [], fileUris: [], uploaded: true };
  return undefined;
}

/**
 * Storage refused the PUT (4xx other than 408/429): the signed upload URLs have expired or are invalid,
 * so uploading to them again cannot work; only a new scan gets fresh ones.
 */
function uploadUrlsRefused(e: unknown): boolean {
  return e instanceof ApiError && e.code === "upload" && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429;
}

export type ScanDeps = {
  api: Api;
  locale: Locale;
  save(s: Session): Promise<void>;
  emit(e: Event): void;
  sleep(ms: number): Promise<void>;
};
export type RunDeps = ScanDeps & {
  frames: () => Promise<string[]>;
  token: () => Promise<string>;
  /** The room tagged for each of `count` frames (capture room chips); null where none was. */
  rooms?: (count: number) => (string | null)[] | undefined;
};
export type ResumeDeps = ScanDeps;

function codeOf(e: unknown): string {
  return e instanceof ApiError ? e.code : "unknown";
}

/** Applies a terminal-or-waiting outcome; returns false when the scan is still pending. */
function applyOutcome(o: Outcome, scan: Session, emit: (e: Event) => void): boolean {
  switch (o.status) {
    case "done": emit({ t: "done", scan, result: o }); return true;
    case "queued": emit({ t: "queued", scan }); return true;
    case "failed": emit({ t: "failed", code: o.reason, scan }); return true;
    case "analyzing":
    case "created": return false;
  }
}

/** Polls `get` every 3 s until the scan leaves "analyzing"; gives up with "timeout" after 10 minutes. */
async function poll(deps: ScanDeps, scan: Session): Promise<void> {
  for (let i = 0; i < MAX_POLLS; i++) {
    await deps.sleep(POLL_INTERVAL_MS);
    try {
      if (applyOutcome(await deps.api.get(scan.scanId, scan.editToken), scan, deps.emit)) return;
    } catch (e) {
      // Like the web flow, poll errors are transient; only a lost scan or lost access is final.
      const code = codeOf(e);
      if (code === "unauthorized" || code === "not_found") return deps.emit({ t: "failed", code, scan });
    }
  }
  deps.emit({ t: "failed", code: "timeout", scan });
}

async function analyse(deps: ScanDeps, scan: Session): Promise<void> {
  deps.emit({ t: "analyzing", scan });
  try {
    if (applyOutcome(await deps.api.analyze(scan.scanId, scan.editToken), scan, deps.emit)) return;
  } catch (e) {
    // The request may still finish server-side, so a network error falls through to polling.
    if (codeOf(e) !== "network") return deps.emit({ t: "failed", code: codeOf(e), scan });
  }
  await poll(deps, scan);
}

/**
 * Runs one scan end to end. Returns the retry context (undefined if no scan was created yet, or if its
 * upload URLs were refused). Retrying with it re-uploads the same frames to the same scan or re-runs
 * analysis; it never calls `create` again.
 */
export async function runScan(deps: RunDeps, prior?: RetryContext): Promise<RetryContext | undefined> {
  const { api, emit } = deps;
  let ctx = prior;

  if (!ctx) {
    emit({ t: "preparing" });
    let fileUris: string[];
    try {
      fileUris = await deps.frames();
    } catch (e) {
      emit({ t: "failed", code: e instanceof RangeError ? "too_many_photos" : "frames" });
      return undefined;
    }
    try {
      const rooms = deps.rooms?.(fileUris.length);
      const frameRooms = rooms?.length === fileUris.length ? roomsPayload(rooms) : undefined;
      const created = await api.create({
        turnstileToken: await deps.token(),
        locale: deps.locale,
        frameCount: fileUris.length,
        ...(frameRooms ? { frameRooms } : {}),
      });
      const session = { scanId: created.scanId, editToken: created.editToken, shareSlug: created.shareSlug };
      ctx = { session, uploadUrls: created.uploadUrls, fileUris, uploaded: false };
    } catch (e) {
      emit({ t: "failed", code: codeOf(e) });
      return undefined;
    }
  }

  if (!prior) {
    // Persisting is best effort: a keychain error must not lose the scan we just created.
    await deps.save(ctx.session).catch(() => {});
  }

  if (!ctx.uploaded) {
    const total = ctx.fileUris.length;
    emit({ t: "uploading", done: 0, total });
    try {
      await api.upload(ctx.uploadUrls, ctx.fileUris, (done) => emit({ t: "uploading", done, total }));
    } catch (e) {
      // No retry context and no scan in the state: a retry prepares new frames and creates a new scan.
      if (uploadUrlsRefused(e)) {
        emit({ t: "failed", code: "upload_expired" });
        return undefined;
      }
      emit({ t: "failed", code: codeOf(e), scan: ctx.session });
      return ctx;
    }
    ctx = { ...ctx, uploaded: true };
  }

  await analyse(deps, ctx.session);
  return ctx;
}

/** Re-attaches to a saved scan after the app was killed: reads its state, polling while it analyses. */
export async function resume(deps: ResumeDeps, saved: Session): Promise<void> {
  try {
    const o = await deps.api.get(saved.scanId, saved.editToken);
    // Created but never analysed: ask the server to analyse (it fails safely with frames_missing if uploads were incomplete).
    if (o.status === "created") return await analyse(deps, saved);
    if (applyOutcome(o, saved, deps.emit)) return;
  } catch (e) {
    return deps.emit({ t: "failed", code: codeOf(e), scan: saved });
  }
  deps.emit({ t: "analyzing", scan: saved });
  await poll(deps, saved);
}
