import { Check } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProviderForm } from "@/components/forms/ProviderForm";
import { getDictionary, isLocale } from "@/lib/i18n";

export default async function ProvidersPage({ params }: PageProps<"/[locale]/providers">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <>
      <PageHeader locale={locale} t={t} />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{t.providers.title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-white/55">{t.providers.lead}</p>
        <ul className="mt-6 space-y-3">
          {t.providers.points.map((p) => (
            <li key={p} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-sand-600" aria-hidden="true" />{p}</li>
          ))}
        </ul>
        <div className="mt-10"><ProviderForm t={t} /></div>
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}
