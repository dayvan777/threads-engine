"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { firmApi } from "@/client/api";
import { fmt, type Dict } from "@/lib/i18n";
import { Card, H2, pillClass } from "@/components/mk/ui";

export const TERMS_MAX = 500;

/**
 * The firm's own cancellation terms, optional. Customers see exactly this text on the booking sheet; empty means the
 * sheet says the terms come with the confirmation (nothing is made up for the firm).
 */
export function CancellationTerms({ t, initial }: { t: Dict["firma"]["tariffs"]; initial: string | null }) {
  const router = useRouter();
  const uid = useId();
  const [saved, setSaved] = useState(initial ?? "");
  const [value, setValue] = useState(initial ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const tooLong = value.trim().length > TERMS_MAX;
  const dirty = value.trim() !== saved.trim();

  const save = async () => {
    if (tooLong) return;
    setState("saving");
    try {
      const r = await firmApi.saveCancellationTerms(value.trim());
      setSaved(r.cancellationTerms ?? "");
      setValue(r.cancellationTerms ?? "");
      setState("saved");
      router.refresh();
    } catch {
      setState("error");
    }
  };

  return (
    <Card aria-labelledby={`${uid}-h`} className="mt-4 p-5 sm:p-6">
      <H2 id={`${uid}-h`}>{t.termsTitle}</H2>
      <p className="mt-0.5 text-[13px] text-mk-ink2">{t.termsLead}</p>
      <label htmlFor={`${uid}-terms`} className="sr-only">{t.termsTitle}</label>
      <textarea
        id={`${uid}-terms`}
        value={value}
        rows={5}
        onChange={(e) => {
          setValue(e.target.value);
          if (state !== "saving") setState("idle");
        }}
        aria-invalid={tooLong}
        aria-describedby={`${uid}-count`}
        className="mt-3 w-full resize-y rounded-xl bg-mk-soft px-4 py-3 text-[15px] leading-[21px] outline-none transition-shadow focus:bg-white focus:shadow-[0_0_0_2px_var(--color-mk-kraft)] aria-[invalid=true]:shadow-[0_0_0_1.5px_var(--color-mk-error)]"
      />
      <p id={`${uid}-count`} className={tooLong ? "mt-1 text-[12.5px] text-mk-error" : "mt-1 text-[12.5px] text-mk-ink2"}>
        {tooLong ? t.termsTooLong : fmt(t.termsCount, { n: value.trim().length })}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className={pillClass("primary")} onClick={save} disabled={!dirty || tooLong || state === "saving"} aria-busy={state === "saving"}>
          {state === "saving" ? t.saving : t.termsSave}
        </button>
        <span role="status" className="text-[12.5px]">
          {state === "saved" && !dirty && <b className="font-semibold text-mk-booked">{t.termsSaved}</b>}
          {state === "error" && <span className="text-mk-error">{t.saveError}</span>}
        </span>
      </div>
    </Card>
  );
}
