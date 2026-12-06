import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { EMPTY_NOTES, parsePlanNotes, type PlanNotes } from "~/lib/plan";
import { secureStore } from "~/native/secureStore";
import { useScan } from "~/scan/ScanProvider";

const PLAN_KEY = "movescan.plan";

type PlanStore = { notes: PlanNotes; update(patch: Partial<PlanNotes>): void };
const Ctx = createContext<PlanStore | null>(null);

/**
 * "Bis zum Umzug" notes for the current result (when it arrived, checked, on the waitlist, the moving day), kept
 * on this phone only, under the scan's id: a new scan starts a fresh plan.
 */
export function PlanProvider({ children }: { children: ReactNode }) {
  const { state } = useScan();
  const scanId = state.k === "done" ? state.scan.scanId : null;
  const [notes, setNotes] = useState<PlanNotes>(EMPTY_NOTES);

  useEffect(() => {
    if (!scanId) return setNotes(EMPTY_NOTES);
    // Web demo build: a scan from this afternoon, nothing else done yet.
    if (Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1") {
      const d = new Date();
      d.setHours(14, 32, 0, 0);
      return setNotes({ ...EMPTY_NOTES, scannedAt: d.getTime() });
    }
    let alive = true;
    void secureStore.get(PLAN_KEY).then(
      (raw) => {
        if (!alive) return;
        const saved = parse(raw);
        if (saved?.scanId === scanId) return setNotes(saved.notes);
        const fresh = { ...EMPTY_NOTES, scannedAt: Date.now() };
        setNotes(fresh);
        void secureStore.set(PLAN_KEY, JSON.stringify({ scanId, notes: fresh })).catch(() => {});
      },
      () => alive && setNotes({ ...EMPTY_NOTES, scannedAt: Date.now() }),
    );
    return () => {
      alive = false;
    };
  }, [scanId]);

  const update = useCallback(
    (patch: Partial<PlanNotes>) => {
      setNotes((n) => {
        const next = { ...n, ...patch };
        if (scanId && !(Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1")) {
          void secureStore.set(PLAN_KEY, JSON.stringify({ scanId, notes: next })).catch(() => {});
        }
        return next;
      });
    },
    [scanId],
  );

  const value = useMemo(() => ({ notes, update }), [notes, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function parse(raw: string | null): { scanId: string; notes: PlanNotes } | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { scanId?: unknown; notes?: unknown };
    return typeof v.scanId === "string" ? { scanId: v.scanId, notes: parsePlanNotes(JSON.stringify(v.notes ?? null)) } : null;
  } catch {
    return null;
  }
}

export function usePlan(): PlanStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlan outside PlanProvider");
  return v;
}
