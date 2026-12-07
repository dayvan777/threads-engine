"use client";
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import type { Locale } from "@/domain/funFacts";
import type { FirmInboxRow } from "@/client/marketTypes";
import { INBOX_FILTERS, filterCounts, matchesFilter, rowStatus, type InboxFilterKey } from "@/client/firm/inbox";
import { eur, floorText, m3, receivedLabel, shortDate } from "@/client/firm/format";
import { fmt, type Dict } from "@/lib/i18n";
import { Card, H2, Route, StatusPill } from "@/components/mk/ui";

type Props = {
  t: Dict["firma"];
  locale: Locale;
  rows: FirmInboxRow[];
  selectedId: string | null;
  now: string;
  city: string;
  radiusKm: number;
};

/** Wide layout (three columns): a row opens the request next to the list instead of on its own page. */
const WIDE = "(min-width: 1100px)";
const COLS = "grid-cols-[86px_minmax(0,1fr)_74px_96px] min-[1360px]:grid-cols-[92px_minmax(0,1fr)_52px_76px_100px]";

export function Inbox({ t, locale, rows, selectedId, now, city, radiusKm }: Props) {
  const I = t.inbox;
  const uid = useId();
  const router = useRouter();
  const [filter, setFilter] = useState<InboxFilterKey>("all");
  const [pending, setPending] = useState<string | null>(null);
  const [, start] = useTransition();
  const counts = filterCounts(rows);
  const shown = rows.filter((r) => matchesFilter(r, filter));
  const current = pending ?? selectedId;

  const sub = (r: FirmInboxRow) => {
    const s = rowStatus(r);
    if (s === "lost") return I.lost;
    if (s === "declined") return I.declined;
    const floor = r.origin === "link" ? floorText(r.fromFloor, r.fromElevator, t, false) : floorText(r.fromFloor, r.fromElevator, t);
    return (
      <>
        {r.origin === "link" && <span className="font-semibold text-mk-kraft">{I.ownLink}</span>}
        {r.origin === "link" && " · "}
        {floor}
      </>
    );
  };

  const open = (e: React.MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !window.matchMedia(WIDE).matches) return;
    e.preventDefault();
    setPending(id);
    start(() => {
      router.push(`/${locale}/firma?r=${id}`, { scroll: false });
    });
  };

  return (
    <Card aria-labelledby={`${uid}-h`} className="flex min-h-0 flex-col overflow-hidden pt-[18px]">
      <div className="px-4 sm:px-[18px]">
        <H2 id={`${uid}-h`}>{I.title}</H2>
        <p className="mt-0.5 text-[13px] text-mk-ink2">{fmt(I.lead, { city, km: radiusKm })}</p>
      </div>
      <div role="group" aria-label={I.filterLabel} className="mx-4 mb-1.5 mt-3.5 flex h-[34px] rounded-full bg-mk-fill p-0.5 sm:mx-[18px]">
        {INBOX_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={clsx(
              "flex flex-1 items-center justify-center gap-[5px] rounded-full text-[13.5px] transition-[background-color,box-shadow]",
              filter === f ? "bg-white font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.08)]" : "font-medium",
            )}
          >
            {I.filters[f]} <b className="font-semibold text-mk-ink2">{counts[f]}</b>
          </button>
        ))}
      </div>

      {/* column heads, only where the rows are a table */}
      <div aria-hidden className={clsx("hidden border-b-[0.5px] border-mk-sep px-[18px] py-2 text-[12.5px] font-medium text-mk-ink2 md:grid", COLS)}>
        <span className="px-1.5 pl-0">{I.cols.received}</span>
        <span className="px-1.5">{I.cols.route}</span>
        <span className="hidden px-1.5 text-right min-[1360px]:block">{I.cols.volume}</span>
        <span className="px-1.5 text-right">{I.cols.price}</span>
        <span className="pl-2">{I.cols.status}</span>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        {shown.map((r) => {
          const s = rowStatus(r);
          const sel = r.id === current;
          return (
            <li key={r.id} className="border-b-[0.5px] border-mk-sep">
              <Link
                href={`/${locale}/firma/anfragen/${r.id}`}
                onClick={(e) => open(e, r.id)}
                aria-current={sel ? "true" : undefined}
                className={clsx(
                  "block px-4 py-3 text-sm leading-[17px] transition-colors sm:px-[18px] md:grid md:h-[52px] md:items-center md:py-0",
                  COLS,
                  sel ? "min-[1100px]:bg-mk-soft min-[1100px]:shadow-[inset_3px_0_0_var(--color-mk-kraft)]" : "hover:bg-mk-soft/60",
                )}
              >
                {/* table layout (md+) */}
                <span className="hidden min-w-0 truncate pr-1.5 md:block">
                  {receivedLabel(r.createdAt, now, locale, t)}
                  <small className="block text-[12.5px] text-mk-ink2">{fmt(I.moveOn, { d: shortDate(r.moveWindow.earliest, locale, t) })}</small>
                </span>
                <span className="hidden min-w-0 px-1.5 md:block">
                  <span className="block truncate" title={`${r.fromStreet} → ${r.toStreet}`}><Route from={r.fromStreet} to={r.toStreet} weight={1.9} /></span>
                  <small className="block truncate text-[12.5px] text-mk-ink2">{sub(r)}</small>
                </span>
                <span className="hidden px-1.5 text-right font-semibold min-[1360px]:block">{m3(r.volumeM3, locale, 0)} m³</span>
                <span className="hidden px-1.5 text-right font-semibold md:block">{r.offerTotalEur === null ? "–" : eur(r.offerTotalEur, locale)}</span>
                <span className="hidden pl-2 md:block">
                  <StatusPill status={s} label={I.status[s]} />
                </span>

                {/* list layout (phones) */}
                <span className="flex items-start justify-between gap-3 md:hidden">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold"><Route from={r.fromStreet} to={r.toStreet} weight={2.2} /></span>
                    <small className="mt-0.5 block truncate text-[12.5px] text-mk-ink2">{sub(r)}</small>
                    <small className="mt-0.5 block text-[12.5px] text-mk-ink2">
                      {receivedLabel(r.createdAt, now, locale, t)} · {fmt(I.moveOn, { d: shortDate(r.moveWindow.earliest, locale, t) })} · {m3(r.volumeM3, locale, 0)} m³
                    </small>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="font-semibold">{r.offerTotalEur === null ? "–" : eur(r.offerTotalEur, locale)}</span>
                    <StatusPill status={s} label={I.status[s]} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && (
        <div className="px-[18px] py-10 text-center text-sm text-mk-ink2">
          {rows.length === 0 ? (
            <>
              <p className="font-semibold text-mk-ink">{I.empty}</p>
              <p className="mx-auto mt-1 max-w-xs">{I.emptyLead}</p>
            </>
          ) : (
            <>
              <p>{I.emptyFilter}</p>
              <button type="button" onClick={() => setFilter("all")} className="mt-2 font-semibold text-mk-ink underline-offset-4 hover:underline">
                {I.showAll}
              </button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
