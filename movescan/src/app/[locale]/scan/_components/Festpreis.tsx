"use client";
import clsx from "clsx";
import { Check, MapPin, Package, Shield } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ApiError, api, type MarketOffer, type OffersResponse } from "@/client/api";
import {
  FIELD_ORDER, MAX_FLOOR, NoConsentError, POLL_MS, addDaysIso, bookErrorText, bookedOffer, bookingDays, dayTile, emptyDraft, eur, flowPhase,
  floorText, formatDay, formatValidUntil, keepPolling, offerChips, offersTarget, priceRows, requestErrorText, requestErrors,
  plusEur, scanLocaleOf, toRequestInput, todayBerlin, withAllEur, type AddressDraft, type FieldKey, type RequestDraft,
} from "@/client/festpreis";
import { FESTPREIS_KEY, parseRecord, recordFor, type FestpreisRecord } from "@/client/festpreisRecord";
import { Button } from "@/components/Button";
import { Checkbox, Field, Input, Select } from "@/components/form";
import { consentTextFor } from "@/domain/consent";
import type { Locale } from "@/domain/funFacts";
import type { Item, Totals } from "@/domain/inventory";
import { fmt, formatNumber } from "@/lib/i18n";
import { getFestpreisDictionary, type FestpreisDict } from "@/lib/i18n/festpreis";

const store = {
  load(scanId: string): FestpreisRecord | null {
    try {
      const r = parseRecord(localStorage.getItem(FESTPREIS_KEY));
      return r?.scanId === scanId ? r : null;
    } catch {
      return null;
    }
  },
  save(r: FestpreisRecord) {
    try {
      localStorage.setItem(FESTPREIS_KEY, JSON.stringify(r));
    } catch {
      /* the flow just won't survive a reload */
    }
  },
};

const meta = "text-[15px] leading-5 text-white/55";

/**
 * The Festpreis flow on the web result page, the same steps as the app: request form → firms pricing (how many are in)
 * → offers cheapest first → booking (day, breakdown, no online payment) → booked. Saved per scan in localStorage.
 */
export function Festpreis({ locale, scanId, editToken, items, totals, onOpenChange }: {
  locale: Locale;
  scanId: string;
  editToken: string;
  items: Item[];
  totals: Totals;
  /** Told whether the flow is open (form, offers, booking), so the page can step its own sticky button back. */
  onOpenChange?: (open: boolean) => void;
}) {
  const ft = getFestpreisDictionary(locale);
  const [record, setRecord] = useState<FestpreisRecord | null>(null);
  const [response, setResponse] = useState<OffersResponse | null>(null);
  const [view, setView] = useState<{ k: "idle" } | { k: "form" } | { k: "book"; offerId: string }>({ k: "idle" });
  const [polling, setPolling] = useState(false);
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  useEffect(() => {
    queueMicrotask(() => setRecord(store.load(scanId)));
  }, [scanId]);

  const fetchOffers = useCallback(async () => {
    const r = recordRef.current;
    if (!r) return null;
    try {
      const res = await api.offers(r.requestId, editToken);
      if (recordRef.current?.requestId === r.requestId) setResponse(res);
      return res;
    } catch {
      return null;
    }
  }, [editToken]);

  const requestId = record?.requestId;
  const requestedAt = record?.requestedAt ?? 0;
  const isBooked = !!record?.booking;
  const expected = record?.offersExpected ?? 0;

  // Every 10 s while the tab is visible, until 30 minutes after the request; each return to the tab asks once. `run`
  // ends a tick that was in flight when the tab was hidden or shown again, so there is never a second loop.
  useEffect(() => {
    if (!requestId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let run = 0;
    const stop = () => {
      run++;
      if (timer) clearTimeout(timer);
      timer = undefined;
      setPolling(false);
    };
    const tick = async (mine: number) => {
      const res = await fetchOffers();
      if (mine !== run || document.visibilityState === "hidden") return;
      if (!isBooked && keepPolling({ startedAt: requestedAt, now: Date.now(), response: res, expected })) {
        setPolling(true);
        timer = setTimeout(() => void tick(mine), POLL_MS);
      } else setPolling(false);
    };
    const begin = () => {
      stop();
      void tick(run);
    };
    begin();
    const onVis = () => (document.visibilityState === "visible" ? begin() : stop());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [requestId, requestedAt, isBooked, expected, fetchOffers]);

  // The language the scan was made in: the consent text shown and sent is that language's, word for word.
  const [scanLocale, setScanLocale] = useState<{ scanId: string; locale: Locale } | null>(null);
  useEffect(() => {
    let alive = true;
    api.get(scanId, editToken).then(
      (r) => alive && setScanLocale({ scanId, locale: scanLocaleOf(r, locale) }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [scanId, editToken, locale]);
  const consentLocale = scanLocale?.scanId === scanId ? scanLocale.locale : locale;

  const persist = (r: FestpreisRecord) => {
    store.save(r);
    setRecord(r);
  };

  const fromServer = bookedOffer(response);
  const booked = fromServer?.booking
    ? { firm: fromServer.firm.name, moveDate: fromServer.booking.moveDate, totalEur: fromServer.totalEur }
    : record?.booking ?? null;
  const phase = !record ? "none" : booked ? "booked" : flowPhase(response, record.offersExpected);
  const offers = response?.offers ?? [];
  const bookingOffer = view.k === "book" ? offers.find((o) => o.id === view.offerId) : undefined;

  // While the form, the offers or the booking are open, the page's sticky waitlist button would compete with them.
  const open = (phase === "none" && view.k === "form") || phase === "waiting" || phase === "ready";
  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  return (
    <section className="ms-tile ms-enter mt-3 p-5" aria-labelledby="festpreis-title" data-testid="festpreis" style={{ animationDelay: "240ms" }}>
      {phase === "none" && view.k !== "form" && (
        <div className="flex items-start gap-4">
          {/* The objects are cut against white: they sit on a light plate, as in the app. */}
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#f4f2ee]" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated object image, decorative */}
            <img src="/festpreis/dolly.webp" alt="" width={32} height={50} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="festpreis-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">{ft.cta.title}</h2>
            <p className={clsx(meta, "mt-1")}>{ft.cta.sub}</p>
            <Button className="mt-4 w-full" onClick={() => setView({ k: "form" })}>{ft.cta.button}</Button>
          </div>
        </div>
      )}

      {phase === "none" && view.k === "form" && (
        <RequestForm
          ft={ft} consentLocale={consentLocale} boxes={totals.boxes}
          onCancel={() => setView({ k: "idle" })}
          onSend={async (draft) => {
            const input = toRequestInput(draft, consentLocale); // throws without consent: nothing is sent
            const created = await api.requestQuotes(scanId, editToken, input);
            setResponse(null);
            persist(recordFor(scanId, input, created, Date.now()));
            setView({ k: "idle" });
          }}
        />
      )}

      {phase === "empty" && (
        <>
          <h2 id="festpreis-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">{ft.empty.title}</h2>
          <p className={clsx(meta, "mt-2")}>{ft.empty.body}</p>
        </>
      )}

      {phase === "booked" && booked && (
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 id="festpreis-title" className="text-lg font-semibold">{fmt(ft.booked.title, { firm: booked.firm })}</h2>
            <p className="mt-1.5 text-white/80">{formatDay(booked.moveDate, locale, ft)}</p>
            <p className="tabular mt-0.5 font-display text-3xl font-semibold tracking-[-0.02em]">{eur(booked.totalEur, locale)}</p>
            <p className={clsx(meta, "mt-3")}>{ft.booked.note}</p>
          </div>
          <span className="grid size-28 shrink-0 place-items-center rounded-3xl bg-[#f4f2ee]" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated object image, decorative */}
            <img src="/festpreis/contract.webp" alt="" width={88} height={84} />
          </span>
        </div>
      )}

      {(phase === "waiting" || phase === "ready") && record && !bookingOffer && (
        <Offers
          ft={ft} locale={locale} record={record} response={response} phase={phase} totals={totals} polling={polling}
          onRefresh={() => void fetchOffers()} onChoose={(id) => setView({ k: "book", offerId: id })}
        />
      )}

      {(phase === "waiting" || phase === "ready") && record && bookingOffer && (
        <Booking
          ft={ft} locale={locale} record={record} offer={bookingOffer} items={items} totals={totals}
          onBack={() => setView({ k: "idle" })}
          onBook={async (date) => {
            const b = await api.book(bookingOffer.id, editToken, date);
            persist({ ...record, booking: { offerId: bookingOffer.id, moveDate: b.moveDate, firm: bookingOffer.firm.name, totalEur: bookingOffer.totalEur } });
            setView({ k: "idle" });
            await fetchOffers();
          }}
        />
      )}
    </section>
  );
}

/* ---------- Request form ---------- */

function RequestForm({ ft, consentLocale, boxes, onSend, onCancel }: {
  ft: FestpreisDict;
  /** The scan's language, which the consent text must be in. */
  consentLocale: Locale;
  boxes: number;
  onSend: (d: RequestDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const f = ft.form;
  const [today] = useState(() => todayBerlin(new Date()));
  const [d, setD] = useState<RequestDraft>(() => emptyDraft(today));
  const [touched, setTouched] = useState<Set<FieldKey>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const errors = requestErrors(d, today);
  const show = (k: FieldKey) => ((submitted || touched.has(k)) && errors[k] ? f.errors[errors[k]!] : undefined);
  const blur = (k: FieldKey) => () => setTouched((s) => new Set(s).add(k));
  const set = (patch: Partial<RequestDraft>) => {
    setServerError("");
    setD((v) => ({ ...v, ...patch }));
  };
  const setAddr = (side: "from" | "to", patch: Partial<AddressDraft>) => {
    setServerError("");
    setD((v) => ({ ...v, [side]: { ...v[side], ...patch } }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const first = FIELD_ORDER.find((k) => errors[k]);
    if (first) {
      document.getElementById(`fp-${first.replace(".", "-")}`)?.focus();
      return;
    }
    setSending(true);
    try {
      await onSend(d);
    } catch (err) {
      setServerError(requestErrorText(err instanceof NoConsentError ? "consent" : err instanceof ApiError ? err.code : "server", f.server));
    } finally {
      setSending(false);
    }
  }

  const floors = Array.from({ length: MAX_FLOOR + 1 }, (_, n) => n);
  const address = (side: "from" | "to") => {
    const a = d[side];
    const id = (k: string) => `fp-${side}-${k}`;
    return (
      <fieldset className="mt-6 first:mt-0">
        <legend className="font-display text-xl font-semibold">{side === "from" ? f.from : f.to}</legend>
        <div className="mt-3 grid grid-cols-[1fr_7rem] gap-x-3">
          <Field id={id("street")} label={f.street} error={show(`${side}.street`)}>
            <Input id={id("street")} value={a.street} maxLength={120} autoComplete={side === "from" ? "address-line1" : "off"} invalid={!!show(`${side}.street`)}
              onChange={(e) => setAddr(side, { street: e.target.value })} onBlur={blur(`${side}.street`)} />
          </Field>
          <Field id={id("plz")} label={f.plz} error={show(`${side}.plz`)}>
            <Input id={id("plz")} value={a.plz} inputMode="numeric" maxLength={5} autoComplete={side === "from" ? "postal-code" : "off"} invalid={!!show(`${side}.plz`)}
              onChange={(e) => setAddr(side, { plz: e.target.value.replace(/\D/g, "") })} onBlur={blur(`${side}.plz`)} />
          </Field>
        </div>
        <div className="grid grid-cols-[7rem_1fr] items-center gap-x-4 gap-y-3">
          <label htmlFor={id("floor")} className="font-medium">{f.floor}</label>
          <Select id={id("floor")} value={a.floor} onChange={(e) => setAddr(side, { floor: Number(e.target.value) })}>
            {floors.map((n) => <option key={n} value={n}>{floorText({ floor: n, elevator: false }, ft.floor, false)}</option>)}
          </Select>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          <Toggle id={id("lift")} label={f.elevator} checked={a.elevator} onChange={(elevator) => setAddr(side, { elevator })} />
          <Toggle id={id("parking")} label={f.parking} checked={a.parkingPermit} onChange={(parkingPermit) => setAddr(side, { parkingPermit })} />
        </div>
      </fieldset>
    );
  };

  return (
    <form noValidate onSubmit={submit}>
      <h2 id="festpreis-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">{f.title}</h2>
      <div className="mt-5">
        {address("from")}
        {address("to")}
      </div>

      <fieldset className="mt-6">
        <legend className="font-display text-xl font-semibold">{f.window}</legend>
        <div className="mt-3 grid grid-cols-2 gap-x-3">
          <Field id="fp-earliest" label={f.earliest} error={show("earliest")}>
            <Input id="fp-earliest" type="date" value={d.earliest} min={today} max={addDaysIso(today, 365)} invalid={!!show("earliest")}
              onChange={(e) => set({ earliest: e.target.value, ...(d.latest < e.target.value ? { latest: e.target.value } : {}) })} onBlur={blur("earliest")} />
          </Field>
          <Field id="fp-latest" label={f.latest} error={show("latest")}>
            <Input id="fp-latest" type="date" value={d.latest} min={d.earliest || today} max={addDaysIso(today, 365)} invalid={!!show("latest")}
              onChange={(e) => set({ latest: e.target.value })} onBlur={blur("latest")} />
          </Field>
        </div>
        <Toggle id="fp-boxes" label={f.boxes} hint={boxes > 0 ? fmt(f.boxesNote, { n: boxes }) : undefined} checked={d.wantsBoxes} onChange={(wantsBoxes) => set({ wantsBoxes })} />
      </fieldset>

      <fieldset className="mt-6">
        <legend className="font-display text-xl font-semibold">{f.contact}</legend>
        <div className="mt-3">
          <Field id="fp-name" label={f.name} error={show("name")}>
            <Input id="fp-name" value={d.name} maxLength={80} autoComplete="name" invalid={!!show("name")} onChange={(e) => set({ name: e.target.value })} onBlur={blur("name")} />
          </Field>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field id="fp-phone" label={f.phone} error={show("phone")}>
              <Input id="fp-phone" type="tel" value={d.phone} maxLength={30} autoComplete="tel" invalid={!!show("phone")} onChange={(e) => set({ phone: e.target.value })} onBlur={blur("phone")} />
            </Field>
            <Field id="fp-email" label={f.email} error={show("email")}>
              <Input id="fp-email" type="email" value={d.email} maxLength={254} autoComplete="email" invalid={!!show("email")} onChange={(e) => set({ email: e.target.value })} onBlur={blur("email")} />
            </Field>
          </div>
          <p className={meta}>{f.contactNote}</p>
        </div>
      </fieldset>

      <div className="mt-5">
        <Checkbox id="fp-consent" label={consentTextFor(consentLocale)} checked={d.consent} error={show("consent")} onChange={(e) => set({ consent: e.target.checked })} />
      </div>

      {serverError && <p role="alert" className="mb-3 text-[15px] text-white/80">{serverError}</p>}
      <div className="flex flex-col gap-1 sm:flex-row-reverse sm:items-center sm:gap-3">
        <Button type="submit" className="w-full sm:w-auto sm:flex-1" disabled={sending} aria-busy={sending}>{f.submit}</Button>
        <Button variant="ghost" className="text-white/60" onClick={onCancel}>{f.close}</Button>
      </div>
    </form>
  );
}

function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-sand" />
      <span>
        <span className="block">{label}</span>
        {hint && <span className={clsx(meta, "block")}>{hint}</span>}
      </span>
    </label>
  );
}

/* ---------- Waiting and offers ---------- */

function Offers({ ft, locale, record, response, phase, totals, polling, onRefresh, onChoose }: {
  ft: FestpreisDict;
  locale: Locale;
  record: FestpreisRecord;
  response: OffersResponse | null;
  phase: "waiting" | "ready";
  totals: Totals;
  polling: boolean;
  onRefresh: () => void;
  onChoose: (offerId: string) => void;
}) {
  const o = ft.offers;
  const offers = response?.offers ?? [];
  const n = offers.length;
  const total = offersTarget(response?.offersExpected ?? record.offersExpected);
  return (
    <>
      {phase === "waiting" ? (
        <div>
          <h2 id="festpreis-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">{ft.waiting.title}</h2>
          <p className={clsx(meta, "mt-1")} aria-live="polite">{fmt(total === 1 ? ft.waiting.countOne : ft.waiting.count, { n, total })}</p>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={clsx("h-1.5 flex-1 rounded-full", i < n ? "bg-sand" : "bg-white/10")} />
            ))}
          </div>
          {!polling && <Button variant="ghost" className="mt-2 -ml-2 text-white/60" onClick={onRefresh}>{ft.waiting.refreshButton}</Button>}
        </div>
      ) : (
        <div>
          <h2 id="festpreis-title" className="font-display text-3xl font-semibold tracking-[-0.03em]">{fmt(n === 1 ? o.titleOne : o.title, { n })}</h2>
          <p className={clsx(meta, "mt-1")}>
            {fmt(o.summary, { volume: formatNumber(totals.volumeM3, locale), floor: floorText(record.from, ft.floor) })} ·{" "}
            {fmt(o.route, { from: record.from.plz, to: record.to.plz, n: totals.itemCount })}
          </p>
        </div>
      )}
      {n > 0 && (
        <>
          <p className={clsx(meta, "mt-5")}>
            {o.same} <span className="font-semibold text-white">{o.sameItems}</span> {o.sorted}
          </p>
          <ul className="mt-3 space-y-2.5">
            {offers.map((offer) => (
              <li key={offer.id}><OfferCard offer={offer} ft={ft} locale={locale} onChoose={() => onChoose(offer.id)} /></li>
            ))}
          </ul>
          <p className={clsx(meta, "mt-4")}>{o.fixed}</p>
        </>
      )}
    </>
  );
}

function OfferCard({ offer, ft, locale, onChoose }: { offer: MarketOffer; ft: FestpreisDict; locale: Locale; onChoose: () => void }) {
  const o = ft.offers;
  const price = eur(offer.totalEur, locale);
  const all = withAllEur(offer);
  const chips = offerChips(offer.quote, o.chips);
  return (
    <article className="rounded-[1.25rem] bg-coal-700 p-4" aria-label={`${offer.firm.name}, ${price}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-snug">{offer.firm.name}</h3>
          {offer.earliestDate && <p className={meta}>{fmt(o.earliest, { date: formatDay(offer.earliestDate, locale, ft) })}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="tabular font-display text-[28px] font-semibold leading-8 tracking-[-0.03em]">{price}</p>
          {all !== null
            ? <p className="tabular text-[15px] font-semibold text-sand">{fmt(o.withAll, { price: eur(all, locale) })}</p>
            : <p className={meta}>{o.allIncluded}</p>}
        </div>
      </div>
      {chips.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {chips.map((c) =>
            c.state === "in" ? (
              <li key={c.key} className="inline-flex h-8 items-center gap-1 rounded-[10px] bg-white/[0.07] px-2 text-sm font-medium">
                <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />{c.label}<span className="sr-only">, {o.chips.included}</span>
              </li>
            ) : (
              <li key={c.key} className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-white/10 px-2 text-sm font-medium text-white/60">
                {c.label} <span className="tabular font-semibold text-sand">{plusEur(c.extraEur ?? 0, locale)}</span>
                <span className="sr-only">€, {o.chips.extra}</span>
              </li>
            ),
          )}
        </ul>
      )}
      <p className={clsx(meta, "mt-3 flex items-center gap-1.5")}><Shield className="size-4 shrink-0 text-white/40" aria-hidden="true" />{o.liability}</p>
      <div className="mt-1.5 flex min-h-10 items-center justify-between gap-3">
        <p className={meta}>
          {offer.booking ? o.booked : offer.validUntil ? (offer.expired ? o.expired : fmt(o.validUntil, { date: formatValidUntil(offer.validUntil, locale, ft) })) : null}
        </p>
        {!offer.expired && !offer.booking && (
          <button type="button" onClick={onChoose} aria-label={fmt(o.chooseA11y, { firm: offer.firm.name, price })}
            className="inline-flex min-h-10 items-center rounded-full bg-cream px-5 text-[15px] font-semibold text-black transition-colors hover:bg-white">
            {o.choose}
          </button>
        )}
      </div>
    </article>
  );
}

/* ---------- Booking ---------- */

function Booking({ ft, locale, record, offer, items, totals, onBack, onBook }: {
  ft: FestpreisDict;
  locale: Locale;
  record: FestpreisRecord;
  offer: MarketOffer;
  items: Item[];
  totals: Totals;
  onBack: () => void;
  onBook: (date: string) => Promise<void>;
}) {
  const b = ft.book;
  const [today] = useState(() => todayBerlin(new Date()));
  const days = useMemo(() => bookingDays({ window: record.window, earliestDate: offer.earliestDate, today }), [record.window, offer.earliestDate, today]);
  const [day, setDay] = useState<string | null>(days[0] ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rows = priceRows(offer, b.lines, { volumeM3: totals.volumeM3, locale });
  const takeApart = items.reduce((n, it) => n + (it.needsDisassembly ? it.qty : 0), 0);

  async function submit() {
    if (!day) return;
    setBusy(true);
    setError("");
    try {
      await onBook(day);
    } catch (e) {
      setError(bookErrorText(e instanceof ApiError ? e.code : "server", b.errors));
      setBusy(false);
    }
  }

  return (
    <div>
      <h2 id="festpreis-title" className="text-lg font-semibold">{fmt(b.title, { firm: offer.firm.name })}</h2>
      <p className="tabular mt-2 font-display text-5xl font-semibold tracking-[-0.04em]">{eur(offer.totalEur, locale)}</p>
      <p className={clsx(meta, "mt-1")}>{b.priceNote}</p>

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <h3 id="fp-date" className="font-semibold">{b.date}</h3>
        <span className={meta}>{b.sameDay}</span>
      </div>
      <div role="radiogroup" aria-labelledby="fp-date" className="-mx-5 mt-2.5 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {days.map((iso) => {
          const t = dayTile(iso, ft);
          const on = iso === day;
          return (
            <button key={iso} type="button" role="radio" aria-checked={on} aria-label={formatDay(iso, locale, ft)} onClick={() => setDay(iso)}
              className={clsx("flex h-[72px] w-14 shrink-0 flex-col items-center justify-center rounded-2xl transition-colors",
                on ? "bg-cream text-black" : "bg-coal-700 hover:bg-coal-600")}>
              <span className={clsx("text-[15px]", on ? "text-black/70" : "text-white/55")}>{t.weekday}</span>
              <span className="tabular font-display text-2xl font-semibold leading-7">{t.day}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 divide-y divide-white/[0.07] rounded-[1.25rem] bg-coal-700">
        <div className="flex items-center gap-3 px-4 py-3">
          <MapPin className="size-5 shrink-0 text-white/45" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium">{record.from.street} → {record.to.street}</p>
            <p className={meta}>{floorText(record.from, ft.floor)} → {floorText(record.to, ft.floor)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <Package className="size-5 shrink-0 text-white/45" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium">{fmt(b.inventory, { volume: formatNumber(totals.volumeM3, locale), n: totals.itemCount })}</p>
            <p className={meta}>{takeApart > 0 ? fmt(b.inventorySub, { k: takeApart, b: totals.boxes }) : fmt(b.inventorySubBoxes, { b: totals.boxes })}</p>
          </div>
        </div>
      </div>

      <dl className="mt-3 rounded-[1.25rem] bg-coal-700 px-4 py-2">
        {rows.map((r, i) => (
          <div key={`${r.label}-${i}`} className="flex items-baseline justify-between gap-3 py-1.5">
            <dt className="text-white/60">{r.label}</dt>
            <dd className="tabular whitespace-nowrap">{eur(r.amountEur, locale)}</dd>
          </div>
        ))}
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-white/[0.07] py-2.5">
          <dt className="font-semibold">{b.lines.total}</dt>
          <dd className="tabular whitespace-nowrap font-display text-xl font-semibold">{eur(offer.totalEur, locale)}</dd>
        </div>
      </dl>

      <div className={clsx(meta, "mt-4 space-y-1")}>
        <p>{b.payment}</p>
        <p>{fmt(b.cancel, { firm: offer.firm.name })}</p>
      </div>

      {error && <p role="alert" className="mt-4 text-[15px] text-white/80">{error}</p>}
      <div className="mt-5 flex flex-col gap-1 sm:flex-row-reverse sm:items-center sm:gap-3">
        <Button className="w-full sm:w-auto sm:flex-1" onClick={submit} disabled={!day || busy || offer.expired} aria-busy={busy}>{b.submit}</Button>
        <Button variant="ghost" className="text-white/60" onClick={onBack}>{ft.offers.back}</Button>
      </div>
    </div>
  );
}

