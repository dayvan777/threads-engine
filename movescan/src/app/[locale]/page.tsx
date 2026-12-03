import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { Logo } from "@/components/Logo";
import { PhoneMock } from "@/components/PhoneMock";
import { SiteFooter } from "@/components/SiteFooter";
import { getDictionary, isLocale } from "@/lib/i18n";

export default async function Landing({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <section className="bg-ink-900 text-white">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo label={t.brand} />
          <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
        </header>
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 pb-16 pt-6 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pb-24 md:pt-12">
          <div>
            <p className="font-mono text-sm text-lime">{t.landing.eyebrow}</p>
            <h1 className="mt-4 text-[2.5rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              {t.landing.title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300">{t.landing.lead}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href={`/${locale}/scan`} className="h-14 w-full text-lg sm:w-auto">
                {t.landing.cta}
                <ArrowRight className="size-5" aria-hidden="true" />
              </ButtonLink>
              <span className="text-center text-sm text-ink-300 sm:text-left">{t.landing.ctaNote}</span>
            </div>
          </div>
          <PhoneMock t={t} />
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">{t.landing.howTitle}</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {t.landing.steps.map((s, i) => (
            <li key={s.title} className="border-t border-ink-200 pt-4">
              <span className="font-mono text-sm text-ink-500">0{i + 1}</span>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 leading-relaxed text-ink-500">{s.text}</p>
            </li>
          ))}
        </ol>

        <p className="mt-14 flex max-w-2xl gap-3 text-sm leading-relaxed text-ink-500">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-text" aria-hidden="true" />
          {t.landing.trust}
        </p>

        <Link
          href={`/${locale}/providers`}
          className="mt-10 inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline"
        >
          {t.landing.providersLink}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </main>

      <SiteFooter locale={locale} t={t} />
    </>
  );
}
