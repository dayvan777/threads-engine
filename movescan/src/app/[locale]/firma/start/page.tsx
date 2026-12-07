import { notFound, redirect } from "next/navigation";
import { firmAccount } from "@/server/market/firmPage";
import { getDictionary, isLocale } from "@/lib/i18n";
import { Card } from "@/components/mk/ui";
import { StartForm } from "./StartForm";

export default async function FirmStart({ params }: PageProps<"/[locale]/firma/start">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { userId, firm } = await firmAccount();
  if (!userId) redirect(`/${locale}/firma/login`);
  if (firm) redirect(`/${locale}/firma`);
  const t = getDictionary(locale);
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-4 py-10">
      <Card className="p-6">
        <h1 className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">{t.firma.start.title}</h1>
        <p className="mb-5 mt-1.5 text-[15px] text-mk-ink2">{t.firma.start.lead}</p>
        <StartForm locale={locale} t={t.firma.start} />
      </Card>
    </main>
  );
}
