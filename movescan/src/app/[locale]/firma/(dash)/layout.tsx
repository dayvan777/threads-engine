import { notFound } from "next/navigation";
import { firmPage, firmPageInbox } from "@/server/market/firmPage";
import { isDemoMode } from "@/server/deps";
import { getDictionary, isLocale } from "@/lib/i18n";
import { TopBar } from "../_components/TopBar";

export default async function DashLayout({ children, params }: LayoutProps<"/[locale]/firma">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { firm } = await firmPage(locale);
  const { newCount } = await firmPageInbox(locale);
  const t = getDictionary(locale);
  return (
    <>
      <TopBar
        locale={locale} t={t.firma} brand={t.brand} newCount={newCount} firm={{ legalName: firm.legalName, name: firm.name, city: firm.city }}
        canSignOut={!isDemoMode()}
      />
      {children}
    </>
  );
}
