"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ApiError, firmApi } from "@/client/api";
import type { Dict } from "@/lib/i18n";
import { pillClass } from "@/components/mk/ui";

type T = Dict["firma"]["detail"];

/**
 * Bestätigen / Absagen for a booking the customer asked for. Absagen asks once more, naming the action; after either,
 * the page reloads (the customer sees the answer on their next look).
 */
export function BookingActions({ requestId, t, size = "lg", className }: { requestId: string; t: T; size?: "md" | "lg"; className?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"view" | "cancel">("view");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "conflict" | "error"; text: string } | null>(null);
  const [, start] = useTransition();
  // inside the grey price box the second button is white; on the white Aufträge list it is grey
  const second = size === "lg" ? "white" : "secondary";

  const respond = async (action: "confirm" | "cancel") => {
    setBusy(true);
    setMsg(null);
    try {
      await firmApi.respondToBooking(requestId, action);
      start(() => router.refresh());
    } catch (e) {
      if (e instanceof ApiError && e.code === "conflict") {
        setMsg({ kind: "conflict", text: t.conflict });
        start(() => router.refresh());
      } else setMsg({ kind: "error", text: t.error });
      setMode("view");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      {mode === "cancel" ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="min-w-0 flex-1 basis-56 text-[13.5px] leading-[18px]">{t.cancelBookingConfirm}</p>
          <div className="flex gap-2.5">
            <button type="button" className={pillClass(second, size)} onClick={() => setMode("view")} disabled={busy}>{t.keepBooking}</button>
            <button type="button" className={pillClass("primary", size)} onClick={() => void respond("cancel")} disabled={busy} aria-busy={busy}>
              {t.cancelBookingYes}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <button type="button" className={clsx(pillClass(second, size), "flex-1")} onClick={() => { setMode("cancel"); setMsg(null); }} disabled={busy}>
            {t.cancelBooking}
          </button>
          <button type="button" className={clsx(pillClass("primary", size), "flex-[1.4]")} onClick={() => void respond("confirm")} disabled={busy} aria-busy={busy}>
            {t.confirmBooking}
          </button>
        </div>
      )}
      {msg && (
        <p role="status" className={clsx("mt-2 text-[13px]", msg.kind === "conflict" ? "text-mk-ink2" : "text-mk-error")}>{msg.text}</p>
      )}
    </div>
  );
}
