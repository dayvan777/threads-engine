"use client";
import clsx from "clsx";
import { CircleHelp, Mail, Pencil, Phone, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { groupByRoom } from "@/domain/rooms";
import { ApiError, firmApi } from "@/client/api";
import type { FirmRequestDetail, FirmRequestFull } from "@/client/marketTypes";
import { MAX_OFFER_EUR, dateTime, eur, floorText, longDate, m3, offerEarliestDate, windowLabel } from "@/client/firm/format";
import { rowStatus, streetName } from "@/client/firm/inbox";
import { parseDecimal } from "@/client/firm/tariffForm";
import { fmt, type Dict } from "@/lib/i18n";
import { Card, Route, StatusPill, pillClass, roomImage } from "@/components/mk/ui";
import { BookingActions } from "./BookingActions";

type T = Dict["firma"];
type Props = { t: T; locale: Locale; detail: FirmRequestDetail; now: string; variant?: "column" | "page" };

const itemLabel = (it: Item, t: T) =>
  [it.name, it.needsDisassembly && t.detail.disassembly, it.fragile && t.detail.fragile].filter(Boolean).join(", ");

function Inventory({ items, locale, t }: { items: Item[]; locale: Locale; t: T }) {
  return (
    <div className="mt-4 grid gap-x-[22px] gap-y-1.5 sm:grid-cols-2">
      {groupByRoom(items).map(([room, list]) => {
        const n = list.reduce((s, it) => s + it.qty, 0);
        const v = list.reduce((s, it) => s + it.qty * it.volumeM3, 0);
        return (
          <section key={room} className="pb-1" aria-label={room}>
            <h3 className="flex h-9 items-center gap-2 whitespace-nowrap border-b-[0.5px] border-mk-sep text-[15px] font-semibold">
              <img src={roomImage(room)} alt="" width={32} height={32} className="-ml-1 size-8 object-contain" />
              <span className="min-w-0 truncate">{room}</span>
              <span className="ml-auto text-[13px] font-normal text-mk-ink2">{fmt(t.detail.roomSub, { v: m3(v, locale), n })}</span>
            </h3>
            <ul>
              {list.map((it) => (
                <li key={it.id} className="flex justify-between gap-3 text-[13.5px] leading-[22px]">
                  <span className="min-w-0">
                    {itemLabel(it, t)}
                    {it.uncertain && <em className="ml-1 font-semibold not-italic text-mk-kraft">{t.detail.unsure}</em>}
                  </span>
                  <span className="tabular text-mk-ink2">{it.qty}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Frames({ d, t }: { d: FirmRequestFull; t: T }) {
  if (d.frames.length === 0) {
    return (
      <p className="mt-4 flex h-[84px] items-center justify-center rounded-[10px] bg-mk-soft text-[13px] text-mk-ink2">
        {d.framesDeleted ? t.detail.framesGone : t.detail.framesNone}
      </p>
    );
  }
  return (
    <ul className="mt-4 flex gap-2">
      {d.frames.slice(0, 6).map((src, i) => (
        <li key={src + i} className="h-[84px] min-w-0 flex-1 overflow-hidden rounded-[10px] bg-mk-soft">
          <a href={src} target="_blank" rel="noreferrer">
            <img src={src} alt={fmt(t.detail.frameAlt, { n: i + 1 })} className="size-full object-cover" loading="lazy" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Auto price, inline adjustment, send / decline. Only the offer box changes; nothing else moves. */
function OfferBox({ d, t, locale, now }: { d: FirmRequestFull; t: T; locale: Locale; now: string }) {
  const D = t.detail;
  const router = useRouter();
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"view" | "adjust" | "decline">("view");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "conflict" | "error" | "invalid"; text: string } | null>(null);
  const [, start] = useTransition();
  useEffect(() => {
    if (mode === "adjust") input.current?.focus();
  }, [mode]);

  const offer = d.offer;
  const status = offer?.status ?? null;
  const current = offer?.totalEur ?? d.autoQuote.totalEur;
  const adjusted = offer?.quote.adjustedTotalEur !== undefined;
  // a sent price stays as sent (the customer may be booking it); before that it can be adjusted and sent once
  const canSend = d.status === "open" && (status === null || status === "draft");
  const canDecline = d.status === "open" && (status === null || status === "draft" || status === "sent");

  const refresh = () => start(() => router.refresh());
  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.code === "conflict") {
      setMsg({ kind: "conflict", text: D.conflict });
      setMode("view");
      refresh();
    } else setMsg({ kind: "error", text: D.error });
  };

  const send = async () => {
    let totalEur: number | undefined;
    if (mode === "adjust") {
      const n = parseDecimal(price);
      if (n === null || n <= 0 || n > MAX_OFFER_EUR) {
        setMsg({ kind: "invalid", text: n !== null && n > MAX_OFFER_EUR ? D.priceTooHigh : D.invalidPrice });
        return;
      }
      totalEur = n;
    }
    const earliestDate = offerEarliestDate(d.moveWindow, now);
    if (!earliestDate) {
      setMsg({ kind: "error", text: D.windowPassed });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await firmApi.sendOffer(d.id, { ...(totalEur !== undefined ? { totalEur } : {}), earliestDate });
      setMode("view");
      refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const decline = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await firmApi.decline(d.id);
      refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  let label: React.ReactNode = adjusted ? D.adjusted : D.auto;
  if (status === "sent" && offer?.validUntil) label = <>{D.sent} · {fmt(D.validUntil, { d: dateTime(offer.validUntil, locale, t) })}</>;
  else if (status === "sent") label = D.sent;
  if (d.booking) {
    const state = d.booking.status === "confirmed" ? D.confirmed : d.booking.status === "cancelled" ? t.orders.status.cancelled : D.bookingRequested;
    label = <>{state} · {fmt(D.moveDate, { d: longDate(d.booking.moveDate, locale, t) })}</>;
  }
  else if (status === "expired") label = D.expired;
  else if (d.status === "closed") label = D.closed;

  return (
    <div className="relative shrink-0">
      <div className="flex flex-wrap items-center gap-2.5 rounded-[18px] bg-mk-soft py-3.5 pl-4 pr-3.5 min-[480px]:flex-nowrap">
        {mode === "decline" ? (
          <>
            <p className="min-w-0 flex-1 text-[13.5px] leading-[18px]">{D.declineConfirm}</p>
            <button type="button" className={pillClass("white", "lg")} onClick={() => setMode("view")} disabled={busy}>{D.cancel}</button>
            <button type="button" className={pillClass("primary", "lg")} onClick={decline} disabled={busy}>{D.declineYes}</button>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-none whitespace-nowrap text-[13px] leading-[17px] text-mk-ink2">
              {mode === "adjust" ? <label htmlFor={`${uid}-p`}>{D.priceLabel}</label> : <span className="block whitespace-normal">{label}</span>}
              {mode === "adjust" ? (
                <span className="flex items-baseline gap-1 font-display text-[32px] font-bold leading-9 tracking-[-0.03em] text-mk-ink">
                  <input
                    ref={input}
                    id={`${uid}-p`}
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void send();
                      if (e.key === "Escape") setMode("view");
                    }}
                    aria-describedby={`${uid}-auto`}
                    className="w-[5.2ch] rounded-lg bg-white px-1.5 text-right outline-none shadow-[0_0_0_2px_var(--color-mk-kraft)]"
                  />
                  <span>€</span>
                </span>
              ) : (
                <b className="tabular block font-display text-[32px] font-bold leading-9 tracking-[-0.03em] text-mk-ink">{eur(current, locale)}</b>
              )}
              {mode === "adjust" && (
                <span id={`${uid}-auto`} className="block text-[12px]">{fmt(D.useAuto, { p: eur(d.autoQuote.totalEur, locale) })}</span>
              )}
            </div>
            <div className="hidden flex-1 min-[480px]:block" />
            {canSend && (
              <div className="flex w-full gap-2.5 min-[480px]:w-auto">
                {mode === "adjust" ? (
                  <button type="button" className={pillClass("white", "lg") + " flex-1"} onClick={() => { setMode("view"); setMsg(null); }} disabled={busy}>
                    {D.cancel}
                  </button>
                ) : (
                  <button
                    type="button"
                    className={pillClass("white", "lg") + " flex-1"}
                    onClick={() => { setPrice(String(current).replace(".", ",")); setMode("adjust"); setMsg(null); }}
                  >
                    <Pencil size={16} strokeWidth={2} />
                    {D.adjust}
                  </button>
                )}
                <button type="button" className={pillClass("primary", "lg") + " flex-[1.4]"} onClick={send} disabled={busy}>
                  <Send size={17} strokeWidth={2} />
                  {busy ? D.sending : D.send}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {msg && (
        <p role={msg.kind === "invalid" ? "alert" : "status"} className={clsx("mt-2 text-[13px]", msg.kind === "conflict" ? "text-mk-ink2" : "text-mk-error")}>
          {msg.text}
        </p>
      )}
      {d.booking?.status === "requested" && (
        <div className="mt-2.5">
          <p className="mb-2 text-[13px] leading-[17px] text-mk-ink2">{D.bookingLead}</p>
          <BookingActions requestId={d.id} t={D} />
        </div>
      )}
      {canDecline && mode === "view" && (
        // phones: top-right inside the price box; wider: a quiet line under it
        <div className="absolute right-2 top-2 flex justify-end min-[480px]:static min-[480px]:mt-1.5">
          <button type="button" onClick={() => { setMode("decline"); setMsg(null); }} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-mk-ink2 hover:bg-mk-fill hover:text-mk-ink">
            {D.decline}
          </button>
        </div>
      )}
    </div>
  );
}

export function RequestDetail({ t, locale, detail: d, now, variant = "column" }: Props) {
  const D = t.detail;
  const uid = useId();
  const body = "min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]";

  if (d.redacted) {
    const s = rowStatus(d);
    return (
      <Card aria-labelledby={`${uid}-h`} className={clsx("flex flex-col px-5 py-5 sm:px-[22px]", variant === "column" && "min-h-0")}>
        <h2 id={`${uid}-h`} className="font-display text-[26px] font-bold leading-[30px] tracking-[-0.02em]"><Route from={d.fromStreet} to={d.toStreet} weight={2.6} /></h2>
        <p className="mt-1 text-sm leading-[19px] text-mk-ink2">
          <Route from={floorText(d.fromFloor, d.fromElevator, t)} to={floorText(d.toFloor, d.toElevator, t)} /> · {m3(d.volumeM3, locale)} m³ · {fmt(D.window, { d: windowLabel(d.moveWindow, locale, t) })}
        </p>
        <div className="mt-5 rounded-[18px] bg-mk-soft p-4">
          <p className="flex items-center gap-2 font-semibold">
            {s === "declined" ? D.redactedDeclined : D.redactedLost}
            <StatusPill status={s} label={t.inbox.status[s]} />
          </p>
          <p className="mt-1 text-[13.5px] text-mk-ink2">{D.redactedLead}</p>
          {d.offerTotalEur !== null && <p className="tabular mt-3 font-display text-2xl font-bold tracking-[-0.02em] text-mk-ink2">{eur(d.offerTotalEur, locale)}</p>}
        </div>
      </Card>
    );
  }

  const { from, to } = d.details;
  const unsure = d.items.filter((it) => it.uncertain);
  return (
    <Card aria-labelledby={`${uid}-h`} className={clsx("flex flex-col px-4 py-5 sm:px-[22px]", variant === "column" ? "min-h-0" : "overflow-clip")}>
      <div className={clsx(variant === "column" && body, variant === "column" && "-mr-2 pr-2")}>
        <h2 id={`${uid}-h`} className="font-display text-[26px] font-bold leading-[30px] tracking-[-0.02em]">
          <Route from={streetName(from.street)} to={streetName(to.street)} weight={2.6} />
        </h2>
        <p className="mt-[3px] text-sm leading-[19px] text-mk-ink2">
          <Route from={`${from.street}, ${floorText(from.floor, from.elevator, t)}`} to={`${to.street}, ${floorText(to.floor, to.elevator, t)}`} />
          <br />
          {fmt(D.km, { n: d.details.fromToKm })} · {m3(d.totals.volumeM3, locale)} m³ · {fmt(D.items, { n: d.totals.itemCount })} ·{" "}
          {fmt(D.window, { d: windowLabel(d.moveWindow, locale, t) })}
          {d.origin === "link" && <> · <span className="font-semibold text-mk-kraft">{t.inbox.ownLink}</span></>}
        </p>
        {d.booking && (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-mk-soft px-3.5 py-2.5 text-[13.5px]">
            <span className="font-semibold">{d.contact.name}</span>
            <a href={`tel:${d.contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-mk-ink2 hover:text-mk-ink">
              <Phone size={14} strokeWidth={2} />
              {d.contact.phone}
            </a>
            <a href={`mailto:${d.contact.email}`} className="inline-flex min-w-0 items-center gap-1.5 truncate text-mk-ink2 hover:text-mk-ink">
              <Mail size={14} strokeWidth={2} />
              {d.contact.email}
            </a>
          </p>
        )}
        <Frames d={d} t={t} />
        <Inventory items={d.items} locale={locale} t={t} />
      </div>
      <div className={clsx("shrink-0 pt-4", variant === "page" && "contents")}>
        {unsure.length > 0 && (
          <p className={clsx("mb-3 flex items-center gap-2 text-[13px] text-mk-ink2", variant === "page" && "mt-4")}>
            <span aria-hidden className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-mk-soft text-mk-kraft">
              <CircleHelp size={13} strokeWidth={2.2} />
            </span>
            {fmt(unsure.length === 1 ? D.unsureOne : D.unsureMany, { n: unsure.length, names: unsure.map((it) => it.name).join(", ") })}
          </p>
        )}
        {/* on its own page (phones) the price and actions stay in reach while the inventory scrolls */}
        <div className={clsx(variant === "page" && "sticky bottom-0 -mx-4 -mb-5 bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 sm:-mx-[22px] sm:px-[22px]")}>
          <OfferBox key={d.id} d={d} t={t} locale={locale} now={now} />
        </div>
      </div>
    </Card>
  );
}
