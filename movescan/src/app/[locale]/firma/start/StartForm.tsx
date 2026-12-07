"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, firmApi } from "@/client/api";
import type { Dict } from "@/lib/i18n";
import { validateStart, type StartField as Field } from "@/client/firm/onboard";
import { pillClass } from "@/components/mk/ui";

type T = Dict["firma"]["start"];

/** Onboarding: five fields and optional cancellation terms, validated on blur; then the default tariff applies and the dashboard opens (in review until approved). */
export function StartForm({ locale, t }: { locale: string; t: T }) {
  const router = useRouter();
  const [v, setV] = useState<Record<Field, string>>({ name: "", legalName: "", city: "", depotPlz: "", serviceRadiusKm: "40" });
  const [touched, setTouched] = useState<Set<Field>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** optional; customers see it before they request a booking */
  const [terms, setTerms] = useState("");
  const termsTooLong = terms.trim().length > 500;
  const errors = validateStart(v, t);
  const show = (f: Field) => (submitted || touched.has(f) ? errors[f] : undefined);

  const field = (f: Field, label: string, hint?: string, extra: React.ComponentProps<"input"> = {}) => (
    <div>
      <label htmlFor={`start-${f}`} className="font-medium">{label}</label>
      {hint && <span className="ml-2 text-sm text-mk-ink2">{hint}</span>}
      <input
        id={`start-${f}`}
        value={v[f]}
        onChange={(e) => setV((s) => ({ ...s, [f]: e.target.value }))}
        onBlur={() => setTouched((s) => new Set(s).add(f))}
        aria-invalid={!!show(f)}
        aria-describedby={`start-${f}-err`}
        className="mt-1.5 h-12 w-full rounded-xl bg-mk-soft px-4 text-base outline-none transition-shadow focus:bg-white focus:shadow-[0_0_0_2px_var(--color-mk-kraft)] aria-[invalid=true]:shadow-[0_0_0_1.5px_var(--color-mk-error)]"
        {...extra}
      />
      <p id={`start-${f}-err`} className="mt-1 min-h-5 text-sm text-mk-error">{show(f) ?? ""}</p>
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitted(true);
        setError(null);
        if (Object.keys(errors).length || termsTooLong) return;
        setBusy(true);
        try {
          await firmApi.onboard({
            name: v.name.trim(), legalName: v.legalName.trim(), city: v.city.trim(), depotPlz: v.depotPlz.trim(), serviceRadiusKm: Number(v.serviceRadiusKm),
            ...(terms.trim() ? { cancellationTerms: terms.trim() } : {}),
          });
          router.replace(`/${locale}/firma`);
          router.refresh();
        } catch (err) {
          const code = err instanceof ApiError ? err.code : "server";
          setError(code === "invalid" ? t.errors.invalid : code === "conflict" ? t.errors.conflict : t.errors.server);
          setBusy(false);
        }
      }}
    >
      {field("name", t.name, t.nameHint, { autoComplete: "organization" })}
      {field("legalName", t.legalName, t.legalHint)}
      <div className="grid grid-cols-[1fr_140px] gap-3">
        {field("city", t.city, undefined, { autoComplete: "address-level2" })}
        {field("depotPlz", t.plz, undefined, { inputMode: "numeric", autoComplete: "postal-code", maxLength: 5 })}
      </div>
      {field("serviceRadiusKm", t.radius, t.radiusHint, { inputMode: "numeric" })}
      <div>
        <label htmlFor="start-terms" className="font-medium">{t.terms}</label>
        <span className="ml-2 text-sm text-mk-ink2">{t.termsHint}</span>
        <textarea
          id="start-terms"
          value={terms}
          rows={4}
          onChange={(e) => setTerms(e.target.value)}
          aria-invalid={termsTooLong}
          aria-describedby="start-terms-note"
          className="mt-1.5 w-full resize-y rounded-xl bg-mk-soft px-4 py-3 text-base outline-none transition-shadow focus:bg-white focus:shadow-[0_0_0_2px_var(--color-mk-kraft)] aria-[invalid=true]:shadow-[0_0_0_1.5px_var(--color-mk-error)]"
        />
        <p id="start-terms-note" className={termsTooLong ? "mt-1 min-h-5 text-sm text-mk-error" : "mt-1 min-h-5 text-sm text-mk-ink2"}>
          {termsTooLong ? t.termsHint : t.termsNote}
        </p>
      </div>
      {error && <p role="alert" className="mb-3 text-sm text-mk-error">{error}</p>}
      <button type="submit" className={pillClass("primary", "lg") + " w-full"} disabled={busy}>
        {busy ? t.submitting : t.submit}
      </button>
    </form>
  );
}
