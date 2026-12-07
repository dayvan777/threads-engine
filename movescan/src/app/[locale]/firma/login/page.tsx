import { notFound, redirect } from "next/navigation";
import { firmAccount } from "@/server/market/firmPage";
import { getDictionary, isLocale } from "@/lib/i18n";
import { Card } from "@/components/mk/ui";
import { FirmLoginForm } from "./FirmLoginForm";

export default async function FirmLogin({ params }: PageProps<"/[locale]/firma/login">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { userId, firm } = await firmAccount();
  if (userId) redirect(firm ? `/${locale}/firma` : `/${locale}/firma/start`);
  const t = getDictionary(locale);
  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-4 py-12">
      <p className="mb-5 flex items-center gap-2 font-display text-[21px] font-bold tracking-[-0.02em]">
        <img src="/mk/boxes.webp" alt="" width={34} height={34} className="size-[34px] object-contain" />
        {t.brand}
        <span className="font-sans text-[15px] font-medium tracking-normal text-mk-ink2">{t.firma.forFirms}</span>
      </p>
      <Card className="p-6">
        <h1 className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">{t.firma.login.title}</h1>
        <p className="mb-5 mt-1.5 text-[15px] text-mk-ink2">{t.firma.login.lead}</p>
        <FirmLoginForm locale={locale} t={t.firma.login} />
      </Card>
    </main>
  );
}
