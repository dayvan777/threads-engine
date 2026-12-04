import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getDictionary, isLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Impressum" };

export default async function ImprintPage({ params }: PageProps<"/[locale]/impressum">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const e = process.env;
  const v = (x: string | undefined) => x?.trim() || "—";
  return (
    <>
      <PageHeader locale={locale} t={t} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{locale === "de" ? "Impressum" : "Imprint"}</h1>
        <p className="mt-2 text-sm text-white/55">{locale === "de" ? "Angaben gemäß § 5 DDG" : "Information pursuant to § 5 DDG (German Digital Services Act)"}</p>
        <address className="mt-6 not-italic leading-relaxed">
          {v(e.LEGAL_NAME)}<br />{v(e.LEGAL_STREET)}<br />{v(e.LEGAL_ZIP_CITY)}<br />
          {locale === "de" ? "Deutschland" : "Germany"}
        </address>
        <p className="mt-4 leading-relaxed">
          E-Mail: {v(e.LEGAL_EMAIL)}<br />
          {locale === "de" ? "Telefon" : "Phone"}: {v(e.LEGAL_PHONE)}
        </p>
        {e.LEGAL_VAT_ID && <p className="mt-4">USt-IdNr.: {e.LEGAL_VAT_ID}</p>}
        <p className="mt-6 text-sm leading-relaxed text-white/55">
          {locale === "de"
            ? "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV: siehe oben."
            : "Responsible for content under § 18(2) MStV: see above."}
        </p>
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}
