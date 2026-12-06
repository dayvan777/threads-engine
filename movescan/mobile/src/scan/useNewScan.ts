import { useRouter } from "expo-router";
import { useCallback } from "react";
import { confirmAction } from "~/ui/dialogs";
import { haptics } from "~/ui/haptics";
import { useScan } from "~/scan/ScanProvider";

/**
 * "Neuer Scan" (the round scan button, the menu): the consent sheet, then the camera. With a result on this
 * phone it asks first, since the new scan replaces it.
 */
export function useNewScan(): () => void {
  const router = useRouter();
  const { state, t } = useScan();
  return useCallback(() => {
    const go = () => {
      haptics.impact();
      router.push({ pathname: "/consent", params: { next: "capture" } });
    };
    if (state.k !== "done") return go();
    const n = t.app.newScan;
    confirmAction({ title: n.title, message: n.text, ok: n.confirm, cancel: n.keep, onOk: go });
  }, [router, state.k, t]);
}
