import clsx from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { pillClass } from "@/components/mk/ui";
import { CALCULATORS, CALC_NAV, CALC_ORDER, CTA, calcPath, type CalcSlug, type Faq } from "@/content/calculators";
import { getDictionary } from "@/lib/i18n";

export function calcMetadata(slug: CalcSlug): Metadata {
  const c = CALCULATORS[slug];
  return {
    title: { absolute: `${c.title} · Movescan` },
    description: c.description,
    alternates: { canonical: calcPath(slug) },
    openGraph: { title: c.title, description: c.description, url: calcPath(slug), locale: "de_DE", type: "website" },
  };
}

/** schema.org FAQPage; `<` escaped as the Next.js JSON-LD guide recommends. */
export function FaqJsonLd({ faq }: { faq: Faq[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

function Header({ current }: { current: CalcSlug }) {
  return (
    <header className="border-b-[0.5px] border-mk-sep">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-4 sm:px-6">
        <Link href="/de" className="flex shrink-0 items-center gap-2 font-display text-[20px] font-bold tracking-[-0.02em]">
          <img src="/mk/boxes.webp" alt="" width={32} height={32} className="size-8 object-contain" />
          Movescan
        </Link>
        <nav aria-label={CALC_NAV.label} className="hidden flex-1 gap-1 md:flex">
          {CALC_ORDER.map((s) => (
            <Link
              key={s}
              href={calcPath(s)}
              aria-current={s === current ? "page" : undefined}
              className={clsx(
                "flex h-9 items-center rounded-full px-3.5 font-medium transition-colors",
                s === current ? "bg-mk-fill font-semibold text-mk-ink" : "text-mk-ink2 hover:text-mk-ink",
              )}
            >
              {CALCULATORS[s].short}
            </Link>
          ))}
        </nav>
        <Link href="/de/scan" className={pillClass("primary") + " ml-auto"}>
          {CALC_NAV.scan}
        </Link>
      </div>
    </header>
  );
}

/** Shared frame of the three calculator pages: heading, the calculator, method, film-instead CTA, FAQ, links. */
export function CalcPage({ slug, children }: { slug: CalcSlug; children: ReactNode }) {
  const c = CALCULATORS[slug];
  const others = CALC_ORDER.filter((s) => s !== slug);
  return (
    <div className="mk flex flex-1 flex-col">
      <FaqJsonLd faq={c.faq} />
      <Header current={slug} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <h1 className="font-display text-[38px] font-bold leading-[42px] tracking-[-0.03em] sm:text-[52px] sm:leading-[56px]">{c.h1}</h1>
        <p className="mt-3 max-w-[640px] text-[17px] leading-[25px] text-mk-ink2">{c.lead}</p>

        <div className="mt-8">{children}</div>

        <section aria-labelledby="method" className="mt-14 max-w-[680px]">
          <h2 id="method" className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">{c.methodTitle}</h2>
          {c.method.map((p) => (
            <p key={p} className="mt-3 text-[16px] leading-[24px] text-mk-ink2">{p}</p>
          ))}
        </section>

        <section className="mt-14 grid items-center gap-6 overflow-hidden rounded-[26px] bg-white p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
          <div>
            <h2 className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em] sm:text-[34px] sm:leading-[38px]">{CTA.title}</h2>
            <p className="mt-3 max-w-[520px] text-[16px] leading-[24px] text-mk-ink2">{CTA.text}</p>
            <Link href="/de/scan" className={pillClass("primary", "lg") + " mt-6 h-[52px] w-full px-6 text-[16px] sm:w-auto"}>
              {CTA.button}
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden />
            </Link>
          </div>
          {/* generated diorama: a phone on a tripod filming a miniature living room */}
          <img
            src="/objects/scan-diorama.webp"
            srcSet="/objects/scan-diorama.webp 455w, /objects/scan-diorama@2x.webp 909w"
            sizes="(min-width: 768px) 420px, 80vw"
            alt=""
            width={455}
            height={360}
            loading="lazy"
            className="mx-auto w-full max-w-[420px] object-contain"
          />
        </section>

        <section aria-labelledby="faq" className="mt-14 grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <h2 id="faq" className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">{CALC_NAV.faq}</h2>
          <div className="rounded-[26px] bg-white px-5 sm:px-6">
            {c.faq.map((f) => (
              <details key={f.q} className="group border-t-[0.5px] border-mk-sep first:border-t-0">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus size={18} strokeWidth={2} className="shrink-0 text-mk-ink3 transition-transform duration-200 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="pb-4 pr-8 text-[16px] leading-[24px] text-mk-ink2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <nav aria-labelledby="more" className="mt-14">
          <h2 id="more" className="font-display text-[22px] font-bold tracking-[-0.02em]">{CALC_NAV.more}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {others.map((s) => (
              <li key={s}>
                <Link href={calcPath(s)} className="group flex min-h-[72px] items-center justify-between gap-4 rounded-[22px] bg-white px-5 py-4 transition-colors hover:bg-white/70">
                  <span>
                    <span className="block font-semibold">{CALCULATORS[s].h1}</span>
                    <span className="mt-0.5 block text-[14px] text-mk-ink2">{CALCULATORS[s].teaser}</span>
                  </span>
                  <ArrowRight size={18} strokeWidth={2} className="shrink-0 text-mk-ink3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <SiteFooter locale="de" t={getDictionary("de")} />
    </div>
  );
}
