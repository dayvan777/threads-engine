import { notFound } from "next/navigation";
import { tariffExample } from "@/server/market";
import { firmPage } from "@/server/market/firmPage";
import { getDictionary, isLocale } from "@/lib/i18n";
import { TariffPanel } from "../../_components/TariffPanel";
import { CancellationTerms } from "../../_components/CancellationTerms";

export default async function FirmTariffs({ params }: PageProps<"/[locale]/firma/tarife">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { deps, firm, now } = await firmPage(locale);
  const t = getDictionary(locale);
  return (
    <main className="mx-auto w-full max-w-[460px] flex-1 px-4 pb-6 pt-4 sm:px-6">
      <TariffPanel t={t.firma} locale={locale} tariff={firm.tariff} example={await tariffExample(deps, firm)} now={now.toISOString()} variant="page" />
      <CancellationTerms t={t.firma.tariffs} initial={firm.cancellationTerms} />
    </main>
  );
}
