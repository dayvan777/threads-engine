import { notFound } from "next/navigation";
import { firmInbox } from "@/server/market";
import { firmPage } from "@/server/market/firmPage";
import { getDictionary, isLocale } from "@/lib/i18n";
import { TopBar } from "../_components/TopBar";

export default async function DashLayout({ children, params }: LayoutProps<"/[locale]/firma">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { deps, firm } = await firmPage(locale);
  const { newCount } = await firmInbox(deps, firm, {});
  const t = getDictionary(locale);
  return (
    <>
      <TopBar locale={locale} t={t.firma} brand={t.brand} newCount={newCount} firm={{ legalName: firm.legalName, name: firm.name, city: firm.city }} />
      {children}
    </>
  );
}
