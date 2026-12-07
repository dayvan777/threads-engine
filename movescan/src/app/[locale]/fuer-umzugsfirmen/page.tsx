import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { SiteFooter } from "@/components/SiteFooter";
import { pillClass } from "@/components/mk/ui";
import { getDictionary, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/fuer-umzugsfirmen">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const F = getDictionary(locale).firmsPage;
  return {
    title: { absolute: `${F.metaTitle} · Movescan` },
    description: F.metaDescription,
    alternates: { canonical: `/${locale}/fuer-umzugsfirmen`, languages: { de: "/de/fuer-umzugsfirmen", en: "/en/fuer-umzugsfirmen" } },
    openGraph: { title: F.metaTitle, description: F.metaDescription, url: `/${locale}/fuer-umzugsfirmen`, type: "website" },
  };
}

/** Rendered objects (generated assets), one per row of "what you receive". */
const ROW_IMAGES = ["/mk/sofa.webp", "/mk/van.webp", "/objects/flat.webp", "/objects/fragile.webp", "/objects/contract.webp"];
const h2 = "font-display text-[30px] font-bold leading-[34px] tracking-[-0.025em] sm:text-[40px] sm:leading-[44px]";

/** Landing page for moving firms: what arrives, how it works with the real dashboard, what it costs. Light marketplace look. */
export default async function ForFirms({ params }: PageProps<"/[locale]/fuer-umzugsfirmen">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const F = t.firmsPage;
  const login = `/${locale}/firma/login`;

  return (
    <div className="mk flex flex-1 flex-col">
      <header className="border-b-[0.5px] border-mk-sep">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-4 sm:px-6">
          <Link href={`/${locale}`} className="mr-auto flex items-center gap-2 font-display text-[20px] font-bold tracking-[-0.02em]">
            <img src="/mk/boxes.webp" alt="" width={32} height={32} className="size-8 object-contain" />
            {t.brand}
            <span className="ml-0.5 hidden font-sans text-[15px] font-medium tracking-normal text-mk-ink2 min-[400px]:inline">{t.firma.forFirms}</span>
          </Link>
          <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
          <Link href={login} className={pillClass("quiet")}>{F.login}</Link>
          <Link href={login} className={pillClass("primary") + " max-sm:hidden"}>{F.cta}</Link>
        </div>
      </header>

      <main className="flex-1">
        {/* hero: the promise, one action, the diorama of a phone filming a room */}
        <section className="mx-auto grid max-w-[1200px] items-center gap-6 px-4 pb-12 pt-8 sm:px-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] md:gap-10 md:pb-20 md:pt-16">
          <div>
            {/* sized so "Besichtigungstermin" never needs hyphenating: fits 360 px phones, two lines at 1440 */}
            <h1 className="font-display text-[min(36px,9.4vw)] font-bold leading-[1.08] tracking-[-0.035em] sm:text-[52px] md:text-[44px] lg:text-[54px]">
              {F.title}
            </h1>
            <p className="mt-5 max-w-[540px] text-[18px] leading-[27px] text-mk-ink2">{F.lead}</p>
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link href={login} className={pillClass("primary", "lg") + " h-[54px] px-7 text-[17px]"}>
                {F.cta}
                <ArrowRight size={18} strokeWidth={2.2} aria-hidden />
              </Link>
              <Link href="#so-gehts" className={pillClass("secondary", "lg") + " h-[54px] px-7 text-[17px]"}>{F.ctaSecondary}</Link>
            </div>
            <p className="mt-3 text-[14px] text-mk-ink2">{F.ctaNote}</p>
          </div>
          <img
            src="/objects/scan-diorama.webp"
            srcSet="/objects/scan-diorama.webp 455w, /objects/scan-diorama@2x.webp 909w"
            sizes="(min-width: 768px) 560px, 92vw"
            alt=""
            width={909}
            height={720}
            fetchPriority="high"
            className="order-first mx-auto w-full max-w-[420px] object-contain md:order-none md:max-w-[560px]"
          />
        </section>

        {/* what arrives: one grouped list, concrete rows */}
        <section aria-labelledby="get" className="mx-auto grid max-w-[1200px] gap-6 px-4 pb-14 sm:px-6 md:pb-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
          <div>
            <h2 id="get" className={h2}>{F.get.title}</h2>
            <p className="mt-3 max-w-[440px] text-[17px] leading-[25px] text-mk-ink2">{F.get.lead}</p>
          </div>
          <ul className="rounded-[26px] bg-white px-5 sm:px-6">
            {F.get.rows.map((r, i) => (
              <li key={r.title} className="flex items-center gap-4 border-t-[0.5px] border-mk-sep py-4 first:border-t-0">
                <img src={ROW_IMAGES[i]} alt="" width={64} height={64} loading="lazy" className="size-16 shrink-0 object-contain" />
                <div>
                  <h3 className="text-[17px] font-semibold leading-[22px]">{r.title}</h3>
                  <p className="mt-1 text-[15px] leading-[21px] text-mk-ink2">{r.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* how: three steps, then the real dashboard */}
        <section id="so-gehts" aria-labelledby="how" className="bg-white">
          <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 md:py-20">
            <h2 id="how" className={h2}>{F.how.title}</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
              {F.how.steps.map((s, i) => (
                <li key={s.title}>
                  <h3 className="text-[19px] font-semibold">{i + 1} · {s.title}</h3>
                  <p className="mt-1.5 text-[16px] leading-[23px] text-mk-ink2">{s.text}</p>
                </li>
              ))}
            </ol>
            <figure className="mt-10">
              <div className="overflow-x-auto rounded-[20px] bg-mk-bg shadow-[inset_0_0_0_0.5px_var(--color-mk-sep)] [scrollbar-width:thin] md:overflow-hidden">
                <img
                  src="/firms/dashboard.webp"
                  srcSet="/firms/dashboard.webp 1440w, /firms/dashboard@2x.webp 2880w"
                  sizes="(min-width: 1200px) 1152px, (min-width: 768px) 94vw, 760px"
                  alt={F.how.shotAlt}
                  width={1440}
                  height={900}
                  loading="lazy"
                  className="block h-auto w-[760px] max-w-none md:w-full"
                />
              </div>
              <figcaption className="mt-3 text-[14px] text-mk-ink2">
                {F.how.shotCaption}
                {/* phones see the screenshot at a readable size inside a sideways-scrolling frame */}
                <span className="md:hidden"> {F.how.swipe}</span>
              </figcaption>
            </figure>
            <p className="mt-6 max-w-[640px] text-[17px] leading-[25px]">{F.how.market}</p>
          </div>
        </section>

        {/* costs: two plain facts, no percentage */}
        <section aria-labelledby="costs" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 md:py-20">
          <h2 id="costs" className={h2}>{F.costs.title}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[F.costs.link, F.costs.market].map((c) => (
              <div key={c.label} className="rounded-[26px] bg-white p-6">
                <p className="text-[15px] font-medium text-mk-ink2">{c.label}</p>
                <p className="mt-1 font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">{c.value}</p>
                <p className="mt-3 text-[16px] leading-[23px] text-mk-ink2">{c.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 md:pb-24">
          <div className="rounded-[26px] bg-mk-ink px-6 py-10 text-white sm:px-10 sm:py-14">
            <h2 className="max-w-[720px] font-display text-[30px] font-bold leading-[34px] tracking-[-0.025em] sm:text-[40px] sm:leading-[44px]">{F.final.title}</h2>
            <p className="mt-3 max-w-[560px] text-[17px] leading-[25px] text-white/70">{F.final.text}</p>
            <Link href={login} className={pillClass("white", "lg") + " mt-7 h-[54px] px-7 text-[17px]"}>
              {F.cta}
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} t={t} />
    </div>
  );
}
