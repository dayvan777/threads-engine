"use client";
import { CheckCircle2 } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Turnstile } from "@/components/Turnstile";
import { Checkbox, Field, Input, Select } from "@/components/form";
import { WaitlistSchema } from "@/domain/forms";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { useForm } from "./useForm";
import { COUNTRIES } from "@/app/[locale]/scan/_components/Result";

export function WaitlistForm({ t, locale, scanId, country: initialCountry }: { t: Dict; locale: Locale; scanId?: string; country: string }) {
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState(initialCountry);
  const [plz, setPlz] = useState("");
  const [month, setMonth] = useState("");
  const [consent, setConsent] = useState(false);
  const token = useRef("");
  const onToken = useCallback((tok: string) => { token.current = tok; }, []);
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);

  const values = {
    email, country, locale, consent,
    ...(plz ? { plz } : {}), ...(month ? { moveMonth: month } : {}), ...(scanId ? { scanId } : {}),
  };
  const f = useForm(WaitlistSchema, values, "/api/waitlist", "waitlist_joined");

  if (f.status === "done") {
    return (
      <p role="status" className="flex gap-3 rounded-2xl bg-ink-900 p-5 text-white">
        <CheckCircle2 className="size-6 shrink-0 text-lime" aria-hidden="true" />
        {t.waitlist.done}
      </p>
    );
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void f.submit({ turnstileToken: token.current }); }} className="space-y-2">
      <Field id="wl-email" label={t.waitlist.email} error={f.show("email") && t.errors.email}>
        <Input id="wl-email" type="email" autoComplete="email" value={email} invalid={f.show("email")}
          onChange={(e) => setEmail(e.target.value)} onBlur={f.blur("email")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="wl-country" label={t.waitlist.country}>
          <Select id="wl-country" value={country} onChange={(e) => setCountry(e.target.value)}>
            {COUNTRIES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
            {!COUNTRIES.includes(country as (typeof COUNTRIES)[number]) && <option value={country}>{names.of(country) ?? country}</option>}
          </Select>
        </Field>
        <Field id="wl-plz" label={t.waitlist.plz} error={f.show("plz") && t.errors.plz}>
          <Input id="wl-plz" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={plz} invalid={f.show("plz")}
            placeholder={t.waitlist.plzHint} onChange={(e) => setPlz(e.target.value.replace(/\D/g, ""))} onBlur={f.blur("plz")} />
        </Field>
      </div>
      <Field id="wl-month" label={t.waitlist.month}>
        <Input id="wl-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </Field>
      <Checkbox id="wl-consent" label={t.waitlist.consent} checked={consent}
        onChange={(e) => setConsent(e.target.checked)} error={f.show("consent") && t.errors.consent} />
      <Turnstile onToken={onToken} />
      {f.status === "error" && <p role="alert" className="text-sm text-danger">{t.errors.generic}</p>}
      <Button type="submit" className="w-full" disabled={f.status === "sending"}>{t.waitlist.submit}</Button>
    </form>
  );
}
