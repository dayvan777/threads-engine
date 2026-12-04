import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PRIVACY } from "@/content/privacy";
import { getDictionary, isLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Datenschutz / Privacy" };

export default async function PrivacyPage({ params }: PageProps<"/[locale]/datenschutz">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const c = PRIVACY[locale];
  return (
    <>
      <PageHeader locale={locale} t={t} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{c.title}</h1>
        {process.env.LEGAL_REVIEWED !== "true" && (
          <p className="mt-4 rounded-xl border border-white/10 bg-night-800 px-4 py-3 text-sm font-medium">{c.draft}</p>
        )}
        {c.sections.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="text-lg font-semibold">{s.h}</h2>
            {s.p.map((p) => <p key={p} className="mt-2 leading-relaxed text-white/55">{p}</p>)}
          </section>
        ))}
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}
