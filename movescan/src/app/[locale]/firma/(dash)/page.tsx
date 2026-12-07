import { notFound } from "next/navigation";
import { firmRequestDetail, linkScansThisMonth, tariffExample } from "@/server/market";
import { firmPage, firmPageInbox } from "@/server/market/firmPage";
import { ServiceError } from "@/server/scans/service";
import { appDeps } from "@/server/deps";
import { getDictionary, isLocale } from "@/lib/i18n";
import { monthName } from "@/client/firm/format";
import { LinkStrip } from "../_components/LinkStrip";
import { TariffPanel } from "../_components/TariffPanel";
import { Inbox } from "../_components/Inbox";
import { RequestDetail } from "../_components/RequestDetail";
import { Card } from "@/components/mk/ui";

/** Screen C: Kundenlink, Tarife, Eingang, and the selected request (?r=) side by side from 1100 px; stacked below. */
export default async function FirmDashboard({ params, searchParams }: PageProps<"/[locale]/firma">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { deps, firm, now } = await firmPage(locale);
  const t = getDictionary(locale);
  const r = (await searchParams).r;
  const [{ requests }, example, scans] = await Promise.all([
    firmPageInbox(locale),
    tariffExample(deps, firm),
    linkScansThisMonth(deps, firm),
  ]);
  const selectedId = (typeof r === "string" && requests.some((x) => x.id === r) ? r : requests[0]?.id) ?? null;
  // a request that vanished or is no longer ours shows the empty detail; anything else is a real error
  const detail = selectedId
    ? await firmRequestDetail(deps, firm, selectedId).catch((e) => {
        if (e instanceof ServiceError && (e.code === "not_found" || e.code === "forbidden")) return null;
        throw e;
      })
    : null;
  const nowIso = now.toISOString();
  const url = `${appDeps().appUrl.replace(/\/$/, "")}/f/${firm.slug}`;

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-4 sm:px-6">
      <LinkStrip t={t.firma} url={url} slug={firm.slug} firmName={firm.name} scans={scans} month={monthName(nowIso, t.firma)} />
      <div className="grid gap-4 min-[1100px]:h-[max(640px,calc(100dvh-192px))] min-[1100px]:grid-cols-[300px_minmax(0,1fr)_minmax(0,1.02fr)]">
        <div className="hidden min-h-0 min-w-0 min-[1100px]:flex [&>*]:min-w-0 [&>*]:flex-1">
          <TariffPanel t={t.firma} locale={locale} tariff={firm.tariff} example={example} now={nowIso} />
        </div>
        <Inbox t={t.firma} locale={locale} rows={requests} selectedId={selectedId} now={nowIso} city={firm.city} radiusKm={firm.serviceRadiusKm} />
        <div className="hidden min-h-0 min-w-0 min-[1100px]:flex [&>*]:min-w-0 [&>*]:flex-1">
          {detail ? (
            <RequestDetail t={t.firma} locale={locale} detail={detail} now={nowIso} />
          ) : (
            <Card className="flex items-center justify-center p-6 text-sm text-mk-ink2">{t.firma.detail.select}</Card>
          )}
        </div>
      </div>
    </main>
  );
}
