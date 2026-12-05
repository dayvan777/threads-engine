import type { KeyValueStore } from "~/lib/deviceId";
import type { Session } from "~/lib/scanMachine";

export const SESSION_KEY = "movescan.session";

function isSession(v: unknown): v is Session {
  const s = v as Record<string, unknown> | null;
  return (
    !!s &&
    typeof s.scanId === "string" && s.scanId !== "" &&
    typeof s.editToken === "string" && s.editToken !== "" &&
    typeof s.shareSlug === "string" && s.shareSlug !== ""
  );
}

/** Persists the current scan session (scan id, edit token, share slug) in a key-value store. */
export function createSessionStore(store: KeyValueStore) {
  return {
    async load(): Promise<Session | null> {
      try {
        const raw = await store.get(SESSION_KEY);
        if (!raw) return null;
        const v: unknown = JSON.parse(raw);
        return isSession(v) ? { scanId: v.scanId, editToken: v.editToken, shareSlug: v.shareSlug } : null;
      } catch {
        return null;
      }
    },
    save: (s: Session) => store.set(SESSION_KEY, JSON.stringify(s)),
    /** Call when the user starts a new scan; the store has no delete, so an empty value marks "none". */
    clearSession: () => store.set(SESSION_KEY, ""),
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;
