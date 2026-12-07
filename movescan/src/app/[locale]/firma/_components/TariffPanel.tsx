"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { computeQuote, type MoveDetails, type QuoteLine, type Tariff } from "@/domain/quote";
import type { Item, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { firmApi } from "@/client/api";
import type { FirmTariffExample } from "@/client/marketTypes";
import { eur, inlineReceived, m3 } from "@/client/firm/format";
import { parseTariffForm, sameTariff, tariffToForm, type RateField, type TariffForm, type TariffFormError } from "@/client/firm/tariffForm";
import { fmt, type Dict } from "@/lib/i18n";
import { Card, H2, Switch, pillClass } from "@/components/mk/ui";

type T = Dict["firma"];

/** Used when the firm has no request yet: 24 m³, 3. OG without lift, 45 km, 4 items to dismantle, 2 permits. */
const SAMPLE: { items: Item[]; totals: Totals; details: MoveDetails } = {
  items: [{ id: "sample", room: "", name: "", category: "furniture", qty: 4, volumeM3: 1, weightKg: 1, fragile: false, needsDisassembly: true }],
  totals: { itemCount: 58, volumeM3: 24, weightKg: 1100, boxes: 0, vehicle: "truck_7_5t", vehicleCount: 1, helpers: 3, crewHours: 7 },
  details: {
    from: { floor: 3, elevator: false, parkingPermit: true }, to: { floor: 0, elevator: false, parkingPermit: true },
    depotToFromKm: 15, fromToKm: 15, toToDepotKm: 15, wantsBoxes: false,
  },
};

function lineText(l: QuoteLine, volume: number, tariff: Tariff, locale: Locale, t: T["tariffs"]["lines"]) {
  const p = (n: number) => eur(n, locale);
  const v = m3(volume, locale);
  switch (l.key) {
    case "volume": return fmt(t.volume, { v, p: p(l.unitEur) });
    case "distance": return fmt(t.distance, { km: l.qty, p: p(l.unitEur) });
    case "floors": return fmt(l.qty === 1 ? t.floorsOne : t.floors, { v, n: l.qty, p: p(tariff.floorSurchargePerM3Eur) });
    case "disassembly": return fmt(t.disassembly, { n: l.qty, p: p(l.unitEur) });
    case "parking": return fmt(l.qty === 1 ? t.parkingOne : t.parking, { n: l.qty, p: p(l.unitEur) });
    case "boxes": return fmt(t.boxes, { n: l.qty, p: p(l.unitEur) });
  }
}

function Rate({
  id, label, sub, unit, value, error, onChange,
}: { id: string; label: string; sub?: string; unit: string; value: string; error?: string; onChange: (v: string) => void }) {
  return (
    <div className="relative flex min-h-[46px] items-center justify-between gap-2.5 py-1.5 [&+&]:border-t-[0.5px] [&+&]:border-mk-sep">
      <label htmlFor={id} className="min-w-0 font-medium leading-[18px]">
        {label}
        {sub && <span className="block text-[12.5px] font-normal text-mk-ink2">{sub}</span>}
        {error && <span id={`${id}-err`} className="block text-[12.5px] font-normal text-mk-error">{error}</span>}
      </label>
      <span
        className={clsx(
          "flex h-[34px] min-w-[94px] shrink-0 cursor-text items-center justify-end gap-1 rounded-[10px] px-2.5 font-semibold transition-[background-color,box-shadow]",
          "bg-mk-soft focus-within:bg-white focus-within:shadow-[0_0_0_2px_var(--color-mk-kraft)]",
          error && "shadow-[0_0_0_1.5px_var(--color-mk-error)]",
        )}
        onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}
      >
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          size={Math.max(2, value.length)}
          className="min-w-[2ch] bg-transparent text-right mk-bare outline-none [field-sizing:content]"
        />
        <span className="whitespace-nowrap text-[13px] font-normal text-mk-ink2">{unit}</span>
      </span>
    </div>
  );
}

type Props = {
  t: T;
  locale: Locale;
  tariff: Tariff;
  example: FirmTariffExample | null;
  now: string;
  /** "column": the left column of the dashboard; "page": the Tarife tab */
  variant?: "column" | "page";
};

export function TariffPanel({ t, locale, tariff: saved0, example, now, variant = "column" }: Props) {
  const T = t.tariffs;
  const router = useRouter();
  const uid = useId();
  const [saved, setSaved] = useState(saved0);
  const [form, setForm] = useState<TariffForm>(() => tariffToForm(saved0));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const { tariff, errors } = useMemo(() => parseTariffForm(form, saved), [form, saved]);
  const dirty = !sameTariff(tariff, saved) || Object.keys(errors).length > 0;
  const msg = (e?: TariffFormError) =>
    e === "positive" ? T.invalidPositive : e === "integer" ? T.invalidInteger : e === "minimum" ? T.minimumTooLow : e ? T.invalidNumber : undefined;
  const set = (k: keyof TariffForm) => (v: string | boolean) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (state !== "saving") setState("idle");
  };

  const ex = example ?? SAMPLE;
  const quote = useMemo(() => computeQuote({ ...ex, tariff }), [ex, tariff]);
  const sum = quote.lines.reduce((s, l) => s + l.totalEur, 0);

  const save = async () => {
    if (Object.keys(errors).length) return;
    setState("saving");
    try {
      const r = await firmApi.saveTariff(tariff);
      setSaved(r.tariff);
      setForm(tariffToForm(r.tariff));
      setState("saved");
      router.refresh();
    } catch {
      setState("error");
    }
  };

  const rates: [RateField, string, string | undefined, string][] = [
    ["pricePerM3Eur", T.volume, T.volumeSub, T.perM3],
    ["pricePerKmEur", T.distance, T.distanceSub, T.perKm],
    ["floorSurchargePerM3Eur", T.floors, T.floorsSub, T.perM3],
    ["disassemblyPerItemEur", T.disassembly, undefined, T.perItem],
    ["parkingPermitEur", T.parking, T.parkingSub, T.perAddress],
    ["minimumPriceEur", T.minimum, undefined, T.eur],
  ];

  return (
    <Card
      aria-labelledby={`${uid}-h`}
      className={clsx("flex flex-col", variant === "column" ? "min-h-0 px-[18px] pb-4 pt-[18px]" : "p-5 sm:p-6")}
    >
      <div className={clsx(variant === "column" && "min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin] -mr-2 pr-2")}>
        <H2 id={`${uid}-h`}>{T.title}</H2>
        <p className="mt-0.5 text-[13px] text-mk-ink2">{T.lead}</p>
        <div className="mt-2 flex flex-col">
          {rates.map(([k, label, sub, unit]) => (
            <Rate key={k} id={`${uid}-${k}`} label={label} sub={sub} unit={unit} value={form[k]} error={msg(errors[k])} onChange={set(k)} />
          ))}
          <div className="flex min-h-[46px] items-center justify-between gap-2.5 border-t-[0.5px] border-mk-sep py-1.5">
            <div className="font-medium leading-[18px]">
              {T.boxes}
              {form.boxesOn ? (
                <span className="block text-[12.5px] font-normal text-mk-ink2">
                  {/* the included count is edited right in the sub-line, so the row stays one row */}
                  {T.boxesIncludedBefore && <>{T.boxesIncludedBefore} </>}
                  <input
                    aria-label={T.boxesCount}
                    inputMode="numeric"
                    value={form.boxes}
                    onChange={(e) => set("boxes")(e.target.value)}
                    size={Math.max(2, form.boxes.length)}
                    aria-invalid={!!errors.boxes}
                    className="-ml-1 mr-1 h-5 min-w-[2ch] rounded-md bg-mk-soft px-1 text-right font-semibold text-mk-ink mk-bare outline-none [field-sizing:content] focus:bg-white focus:shadow-[0_0_0_1.5px_var(--color-mk-kraft)] aria-[invalid=true]:shadow-[0_0_0_1.5px_var(--color-mk-error)]"
                  />
                  {T.boxesIncludedAfter}
                </span>
              ) : (
                <span className="block text-[12.5px] font-normal text-mk-ink2">{T.boxesOff}</span>
              )}
              {errors.boxes && <span className="block text-[12.5px] font-normal text-mk-error">{msg(errors.boxes)}</span>}
            </div>
            <Switch checked={form.boxesOn} onChange={set("boxesOn")} label={T.boxes} />
          </div>
        </div>

        <div className="mt-3 rounded-2xl bg-mk-soft px-3.5 py-3" aria-live="polite">
          <p className="text-sm font-semibold">
            {T.example} <span className="font-normal text-mk-ink2">· {example ? fmt(T.exampleFrom, { when: inlineReceived(example.createdAt, now, locale, t) }) : T.exampleSample}</span>
          </p>
          {quote.lines.map((l) => (
            <p key={l.key} className="tabular flex justify-between gap-3 text-[13.5px] leading-[23px] text-mk-ink2">
              <span className="min-w-0 truncate">{lineText(l, ex.totals.volumeM3, tariff, locale, T.lines)}</span>
              <span className="font-medium text-mk-ink">{eur(l.totalEur, locale)}</span>
            </p>
          ))}
          {quote.minimumApplied && (
            <p className="tabular flex justify-between gap-3 text-[13.5px] leading-[23px] text-mk-ink2">
              <span>{fmt(T.lines.minimum, { sum: eur(sum, locale) })}</span>
              <span className="font-medium text-mk-ink">{eur(tariff.minimumPriceEur, locale)}</span>
            </p>
          )}
          <p className="mt-[5px] flex items-baseline justify-between border-t-[0.5px] border-[rgb(40_30_20/0.16)] pt-1.5 text-[15px] font-semibold">
            <span>{T.total}</span>
            <span className="font-display text-[22px] font-bold tracking-[-0.02em]">{eur(quote.totalEur, locale)}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 shrink-0">
        {dirty || state === "saving" || state === "error" ? (
          <div className="flex flex-col gap-2">
            {state === "error" && <p role="alert" className="text-[12.5px] text-mk-error">{T.saveError}</p>}
            <div className="flex gap-2">
              <button type="button" className={pillClass("secondary")} onClick={() => { setForm(tariffToForm(saved)); setState("idle"); }}>
                {T.discard}
              </button>
              <button type="button" className={pillClass("primary") + " flex-1"} onClick={save} title={T.note} disabled={state === "saving" || Object.keys(errors).length > 0}>
                {state === "saving" ? T.saving : T.save}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[12.5px] leading-[17px] text-mk-ink2" role="status">
            {state === "saved" && <b className="mr-1 font-semibold text-mk-booked">{T.saved}.</b>}
            {T.note}
          </p>
        )}
      </div>
    </Card>
  );
}
