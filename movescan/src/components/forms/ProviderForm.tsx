"use client";
import { CheckCircle2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Turnstile } from "@/components/Turnstile";
import { Checkbox, Field, Input, Select } from "@/components/form";
import { PROVIDER_VEHICLES, ProviderInterestSchema } from "@/domain/forms";
import type { Dict } from "@/lib/i18n";
import { useForm } from "./useForm";

type Kind = "helper" | "driver" | "company";

export function ProviderForm({ t }: { t: Dict }) {
  const [kind, setKind] = useState<Kind>("driver");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [plz, setPlz] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [consent, setConsent] = useState(false);
  const token = useRef("");
  const onToken = useCallback((tok: string) => { token.current = tok; }, []);

  const values = { kind, name, email, phone, plz, consent, ...(vehicle && kind !== "helper" ? { vehicle } : {}) };
  const f = useForm(ProviderInterestSchema, values, "/api/provider-interest", "provider_interest");

  if (f.status === "done") {
    return (
      <p role="status" className="flex gap-3 rounded-2xl bg-ink-900 p-5 text-white">
        <CheckCircle2 className="size-6 shrink-0 text-sand" aria-hidden="true" />
        {t.providers.done}
      </p>
    );
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void f.submit({ turnstileToken: token.current }); }} className="space-y-2">
      <fieldset className="mb-4">
        <legend className="font-medium">{t.providers.kind}</legend>
        <div className="mt-2 grid gap-2">
          {(Object.keys(t.providers.kinds) as Kind[]).map((k) => (
            <label key={k} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${kind === k ? "border-sand/70 bg-sand/10" : "border-white/10 bg-white/[0.03]"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-4 accent-sand" />
              {t.providers.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field id="pi-name" label={t.providers.name} error={f.show("name") && t.errors.required}>
        <Input id="pi-name" autoComplete="name" value={name} invalid={f.show("name")} onChange={(e) => setName(e.target.value)} onBlur={f.blur("name")} />
      </Field>
      <Field id="pi-email" label={t.providers.email} error={f.show("email") && t.errors.email}>
        <Input id="pi-email" type="email" autoComplete="email" value={email} invalid={f.show("email")} onChange={(e) => setEmail(e.target.value)} onBlur={f.blur("email")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="pi-phone" label={t.providers.phone} error={f.show("phone") && t.errors.phone}>
          <Input id="pi-phone" type="tel" autoComplete="tel" value={phone} invalid={f.show("phone")} onChange={(e) => setPhone(e.target.value)} onBlur={f.blur("phone")} />
        </Field>
        <Field id="pi-plz" label={t.providers.plz} error={f.show("plz") && t.errors.plz}>
          <Input id="pi-plz" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={plz} invalid={f.show("plz")}
            onChange={(e) => setPlz(e.target.value.replace(/\D/g, ""))} onBlur={f.blur("plz")} />
        </Field>
      </div>
      {kind !== "helper" && (
        <Field id="pi-vehicle" label={t.providers.vehicle} error={f.show("vehicle") && t.errors.vehicle}>
          <Select id="pi-vehicle" value={vehicle} invalid={f.show("vehicle")} onChange={(e) => setVehicle(e.target.value)} onBlur={f.blur("vehicle")}>
            <option value="" disabled>—</option>
            {PROVIDER_VEHICLES.map((v) => <option key={v} value={v}>{t.providers.vehicles[v]}</option>)}
          </Select>
        </Field>
      )}
      <Checkbox id="pi-consent" label={t.providers.consent} checked={consent}
        onChange={(e) => setConsent(e.target.checked)} error={f.show("consent") && t.errors.consent} />
      <Turnstile onToken={onToken} />
      {f.status === "error" && <p role="alert" className="text-sm text-danger">{t.errors.generic}</p>}
      <Button type="submit" variant="dark" className="w-full" disabled={f.status === "sending"}>{t.providers.submit}</Button>
    </form>
  );
}
