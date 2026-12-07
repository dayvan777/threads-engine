import { ArrowRight, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firmBookings } from "@/server/market";
import { firmPage } from "@/server/market/firmPage";
import { fmt, getDictionary, isLocale } from "@/lib/i18n";
import { eur, floorText, longDate, m3 } from "@/client/firm/format";
import { Card, H2, StatusPill, pillClass } from "@/components/mk/ui";
import { BookingActions } from "../../_components/BookingActions";

/** Booking requests and booked moves: date, route with full addresses, fixed price, the customer's contact, Bestätigen / Absagen. */
export default async function FirmOrders({ params }: PageProps<"/[locale]/firma/auftraege">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { deps, firm } = await firmPage(locale);
  const t = getDictionary(locale).firma;
  const O = t.orders;
  const rows = await firmBookings(deps, firm);
  return (
    <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pb-6 pt-4 sm:px-6">
      <Card className="overflow-hidden pt-[18px]">
        <div className="px-4 sm:px-[18px]">
          <H2>{O.title}</H2>
          <p className="mt-0.5 text-[13px] text-mk-ink2">{O.lead}</p>
        </div>
        {rows.length === 0 ? (
          <div className="px-[18px] py-12 text-center text-sm text-mk-ink2">
            <p className="font-semibold text-mk-ink">{O.empty}</p>
            <p className="mx-auto mt-1 max-w-xs">{O.emptyLead}</p>
            <Link href={`/${locale}/firma`} className={pillClass("secondary") + " mt-4"}>{O.toRequests}</Link>
          </div>
        ) : (
          <>
            <div aria-hidden className="mt-3 hidden grid-cols-[150px_minmax(0,1fr)_100px_minmax(0,260px)] border-b-[0.5px] border-mk-sep px-[18px] py-2 text-[12.5px] font-medium text-mk-ink2 md:grid">
              <span>{O.cols.date}</span>
              <span className="px-3">{O.cols.route}</span>
              <span className="px-3 text-right">{O.cols.total}</span>
              <span className="pl-3">{O.cols.contact}</span>
            </div>
            <ul className="mt-3 md:mt-0">
              {rows.map((b) => (
                <li key={b.requestId} className="border-t-[0.5px] border-mk-sep md:border-t-0 md:border-b-[0.5px] md:last:border-b-0">
                  <div className="grid gap-2 px-4 py-3.5 text-sm leading-[18px] sm:px-[18px] md:grid-cols-[150px_minmax(0,1fr)_100px_minmax(0,260px)] md:items-start md:gap-0">
                    <div className="flex items-center justify-between gap-2 md:block">
                      <span className="font-semibold">{longDate(b.moveDate, locale, t)}</span>
                      <span className="md:mt-1.5 md:block">
                        <StatusPill status={b.status === "cancelled" ? "closed" : b.status === "confirmed" ? "booked" : "sent"} label={O.status[b.status]} />
                      </span>
                    </div>
                    <Link href={`/${locale}/firma/anfragen/${b.requestId}`} className="min-w-0 hover:underline md:px-3">
                      <span className="block">{b.from.street || b.from.plz}, {floorText(b.from.floor, b.from.elevator, t)}</span>
                      <span className="block"><ArrowRight aria-label="→" role="img" size={13} strokeWidth={2} className="mr-1 inline-block align-[-0.05em]" />{b.to.street || b.to.plz}, {floorText(b.to.floor, b.to.elevator, t)}</span>
                      <small className="mt-0.5 block text-[12.5px] text-mk-ink2">
                        {fmt(t.detail.km, { n: b.fromToKm })} · {m3(b.volumeM3, locale)} m³ · {fmt(t.detail.items, { n: b.itemCount })}
                        {b.origin === "link" && <> · <span className="font-semibold text-mk-kraft">{t.inbox.ownLink}</span></>}
                      </small>
                    </Link>
                    <span className="font-display text-lg font-bold tracking-[-0.02em] md:px-3 md:text-right md:text-[15px] md:font-sans md:font-semibold md:tracking-normal">
                      {eur(b.totalEur, locale)}
                    </span>
                    <div className="min-w-0 text-[13.5px] md:pl-3">
                      {b.contact ? (
                        <>
                          <span className="block font-semibold">{b.contact.name}</span>
                          <a href={`tel:${b.contact.phone.replace(/\s/g, "")}`} className="mt-0.5 flex items-center gap-1.5 text-mk-ink2 hover:text-mk-ink">
                            <Phone size={13} strokeWidth={2} /> {b.contact.phone}
                          </a>
                          <a href={`mailto:${b.contact.email}`} className="mt-0.5 flex min-w-0 items-center gap-1.5 text-mk-ink2 hover:text-mk-ink">
                            <Mail size={13} strokeWidth={2} /> <span className="truncate">{b.contact.email}</span>
                          </a>
                        </>
                      ) : (
                        <span className="text-mk-ink2">{O.noContact}</span>
                      )}
                    </div>
                  </div>
                  {b.status === "requested" && (
                    <BookingActions requestId={b.requestId} t={t.detail} size="md" className="max-w-[560px] px-4 pb-3.5 sm:px-[18px] md:pl-[168px]" />
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </main>
  );
}
