import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WaitlistForm } from "@/components/forms/WaitlistForm";
import { getDictionary, isLocale } from "@/lib/i18n";

export default async function WaitlistPage({ params, searchParams }: PageProps<"/[locale]/waitlist">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const sp = await searchParams;
  const scan = typeof sp.scan === "string" && /^[0-9a-f-]{36}$/.test(sp.scan) ? sp.scan : undefined;
  const geo = (await headers()).get("x-vercel-ip-country");
  const qc = typeof sp.country === "string" && /^[A-Z]{2}$/.test(sp.country) ? sp.country : undefined;
  const country = qc ?? (geo && /^[A-Z]{2}$/.test(geo) ? geo : process.env.DEFAULT_COUNTRY || "DE");
  return (
    <>
      <PageHeader locale={locale} t={t} />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{country === "DE" ? t.waitlist.title : t.result.ctaOther}</h1>
        <p className="mt-3 text-lg leading-relaxed text-white/55">{t.waitlist.lead}</p>
        <div className="mt-8"><WaitlistForm t={t} locale={locale} scanId={scan} country={country} /></div>
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}
