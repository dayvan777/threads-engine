import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firmRequestDetail } from "@/server/market";
import { firmPage } from "@/server/market/firmPage";
import { ServiceError } from "@/server/scans/service";
import { getDictionary, isLocale } from "@/lib/i18n";
import { RequestDetail } from "../../../_components/RequestDetail";

/** One request on its own page: the phone layout of the detail column. */
export default async function FirmRequestPage({ params }: PageProps<"/[locale]/firma/anfragen/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const { deps, firm, now } = await firmPage(locale);
  const t = getDictionary(locale);
  const detail = await firmRequestDetail(deps, firm, id).catch((e) => {
    if (e instanceof ServiceError && (e.code === "not_found" || e.code === "forbidden" || e.code === "invalid")) notFound();
    throw e;
  });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-4 pb-6 pt-3 sm:px-6">
      <Link href={`/${locale}/firma?r=${id}`} className="-ml-2 inline-flex h-11 w-fit items-center gap-1 rounded-full px-2 font-medium text-mk-ink2 hover:text-mk-ink">
        <ChevronLeft size={20} strokeWidth={2.2} />
        {t.firma.detail.back}
      </Link>
      <RequestDetail t={t.firma} locale={locale} detail={detail} now={now.toISOString()} variant="page" />
    </main>
  );
}
