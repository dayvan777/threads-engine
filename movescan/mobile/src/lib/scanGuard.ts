import type { Api } from "~/lib/api";
import type { ResumeDeps, RunDeps, ScanDeps } from "~/lib/scanMachine";

/** Thrown into a run that belongs to a scan the user has abandoned (reset or a newer run). */
export class Cancelled extends Error {
  constructor() {
    super("cancelled");
  }
}

type IsCurrent = () => boolean;

function checker(isCurrent: IsCurrent) {
  return () => {
    if (!isCurrent()) throw new Cancelled();
  };
}

/** Every api call refuses to start, and its result is dropped, once the run is no longer current. */
function guardApi(api: Api, check: () => void): Api {
  const out: Record<string, unknown> = {};
  for (const [key, fn] of Object.entries(api) as [string, (...a: unknown[]) => Promise<unknown>][]) {
    out[key] = async (...args: unknown[]) => {
      check();
      const result = await fn(...args);
      check();
      return result;
    };
  }
  const guarded = out as Api;
  return {
    ...guarded,
    // Checked after every frame, so an abandoned scan stops uploading instead of finishing in the background.
    upload: (urls, uris, onProgress) =>
      guarded.upload(urls, uris, (done) => {
        check();
        onProgress(done);
      }),
  };
}

/** For one-off calls on a scan (save the list, notify, share): refused once the scan is abandoned. */
export function guardApiCalls(api: Api, isCurrent: IsCurrent): Api {
  return guardApi(api, checker(isCurrent));
}

function guardScan<D extends ScanDeps>(deps: D, isCurrent: IsCurrent): D {
  const check = checker(isCurrent);
  return {
    ...deps,
    api: guardApi(deps.api, check),
    // An abandoned scan must not be persisted, or the next launch would resume it.
    save: async (s) => {
      if (isCurrent()) await deps.save(s);
    },
    emit: (e) => {
      if (isCurrent()) deps.emit(e);
    },
    sleep: async (ms) => {
      await deps.sleep(ms);
      check();
    },
  };
}

export function guardResumeDeps(deps: ResumeDeps, isCurrent: IsCurrent): ResumeDeps {
  return guardScan(deps, isCurrent);
}

/**
 * Wraps a run's dependencies so that, once `isCurrent()` turns false, nothing reaches the
 * server, the session store, the Turnstile widget or the state; frames prepared too late
 * are handed to `discard`.
 */
export function guardRunDeps(
  deps: RunDeps,
  isCurrent: IsCurrent,
  discard: (uris: readonly string[]) => Promise<void>,
): RunDeps {
  const check = checker(isCurrent);
  return {
    ...guardScan(deps, isCurrent),
    frames: async () => {
      check();
      const uris = await deps.frames();
      if (!isCurrent()) {
        await discard(uris);
        throw new Cancelled();
      }
      return uris;
    },
    token: async () => {
      check();
      const token = await deps.token();
      check();
      return token;
    },
  };
}
