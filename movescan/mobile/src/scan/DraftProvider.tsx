import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import type { Item, Totals } from "@/domain/inventory";
import { computeTotals } from "@/domain/totals";
import { editReducer, initEdit, itemsValid, type EditAction, type EditState } from "~/lib/editList";
import { checkedOnSave } from "~/lib/inventoryFilter";
import { Cancelled } from "~/lib/scanGuard";
import { haptics } from "~/ui/haptics";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";

export type SaveStatus = "idle" | "saving" | "invalid" | "error";

type DraftStore = {
  /** The list as edited on this phone (the saved result until the user changes something). */
  items: Item[];
  totals: Totals;
  /** The result as saved on the server. */
  saved: Item[];
  dirty: boolean;
  removed: EditState["removed"];
  status: SaveStatus;
  act(a: EditAction): void;
  save(): Promise<void>;
};

const Ctx = createContext<DraftStore | null>(null);
const EMPTY: Item[] = [];

/**
 * The inventory being edited, shared by the Inventar tab, its live-sum bar and the add sheet. Saving sends the
 * list (items the user changed or added count as checked) and the plan's "Inventar prüfen" step is ticked.
 */
export function DraftProvider({ children }: { children: ReactNode }) {
  const { state, saveItems } = useScan();
  const { update } = usePlan();
  const saved = state.k === "done" ? state.result.items : EMPTY;
  const [s, dispatch] = useReducer(editReducer, saved, initEdit);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const savedRef = useRef(saved);

  // A new result (a save came back, or a new scan): start over from it.
  useEffect(() => {
    if (savedRef.current === saved) return;
    savedRef.current = saved;
    dispatch({ t: "reset", items: saved });
  }, [saved]);

  const totals = useMemo(() => computeTotals(s.items), [s.items]);
  const dirty = useMemo(() => JSON.stringify(s.items) !== JSON.stringify(saved), [s.items, saved]);

  const act = useCallback((a: EditAction) => {
    dispatch(a);
    setStatus((st) => (st === "saving" ? st : "idle"));
  }, []);

  const save = useCallback(async () => {
    if (!itemsValid(s.items)) return setStatus("invalid");
    setStatus("saving");
    try {
      await saveItems(checkedOnSave(saved, s.items));
      haptics.success();
      update({ checked: true });
      setStatus("idle");
    } catch (e) {
      setStatus(e instanceof Cancelled ? "idle" : "error");
    }
  }, [s.items, saved, saveItems, update]);

  const value = useMemo<DraftStore>(
    () => ({ items: s.items, totals, saved, dirty, removed: s.removed, status, act, save }),
    [s.items, s.removed, totals, saved, dirty, status, act, save],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDraft(): DraftStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDraft outside DraftProvider");
  return v;
}
