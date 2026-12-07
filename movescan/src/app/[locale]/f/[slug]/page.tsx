import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { marketDeps } from "@/server/market/session";
import { fmt, getDictionary, isLocale } from "@/lib/i18n";
import { pillClass } from "@/components/mk/ui";

/** Only an approved firm has a public page; a pending or unknown one is a 404. */
const firmBySlug = async (slug: string) => {
  const firm = /^[a-z0-9-]{3,40}$/.test(slug) ? await (await marketDeps()).store.getFirmBySlug(slug) : null;
  return firm?.approvedAt ? firm : null;
};

export async function generateMetadata({ params }: PageProps<"/[locale]/f/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const firm = isLocale(locale) ? await firmBySlug(slug) : null;
  if (!firm || !isLocale(locale)) return { robots: { index: false } };
  const L = getDictionary(locale).firma.landing;
  return { title: fmt(L.title, { firm: firm.name }), description: fmt(L.lead, { firm: firm.name }), robots: { index: false } };
}

/** A firm's customer link: what the free scan is, then straight into the scan flow tagged with the firm. */
export default async function FirmLanding({ params }: PageProps<"/[locale]/f/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const firm = await firmBySlug(slug);
  if (!firm) notFound();
  const t = getDictionary(locale);
  const L = t.firma.landing;
  const steps = L.steps.map((s, i) => ({ ...s, text: fmt(s.text, { firm: firm.name }), img: ["/mk/sofa.webp", "/mk/boxes.webp", "/mk/dolly.webp"][i]! }));
  const scan = `/${locale}/scan?firm=${encodeURIComponent(firm.slug)}`;

  return (
    <div className="mk flex flex-1 flex-col">
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pt-6">
        <p className="flex items-center gap-2 font-display text-[19px] font-bold tracking-[-0.02em]">
          <img src="/mk/boxes.webp" alt="" width={30} height={30} className="size-[30px] object-contain" />
          {t.brand}
        </p>

        <section className="mt-6 grid items-center gap-6 md:mt-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-10">
          <img
            src="/mk/van.webp"
            alt=""
            width={540}
            height={441}
            className="mx-auto w-[min(78vw,320px)] object-contain md:order-last md:w-full md:max-w-[460px]"
          />
          <div>
            <p className="text-[15px] font-medium text-mk-ink2">{fmt(L.from, { firm: firm.name, city: firm.city })}</p>
            <h1 className="mt-2 font-display text-[34px] font-bold leading-[38px] tracking-[-0.025em] sm:text-[46px] sm:leading-[50px]">
              {fmt(L.title, { firm: firm.name })}
            </h1>
            <p className="mt-4 max-w-[520px] text-[17px] leading-[25px] text-mk-ink2">{fmt(L.lead, { firm: firm.name })}</p>
            <Link href={scan} className={pillClass("primary", "lg") + " mt-6 h-[54px] w-full px-7 text-[17px] sm:w-auto"}>
              {L.cta}
              <ArrowRight size={18} strokeWidth={2.2} />
            </Link>
            <p className="mt-3 text-[13px] text-mk-ink2">{L.note}</p>
          </div>
        </section>

        <ol className="mt-10 rounded-[26px] bg-white md:mt-14 md:grid md:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className={
                "flex items-start gap-4 px-5 py-4 md:flex-col md:gap-3 md:px-6 md:py-6 " +
                (i ? "border-t-[0.5px] border-mk-sep md:border-l-[0.5px] md:border-t-0" : "")
              }
            >
              <img src={s.img} alt="" width={56} height={56} className="size-14 shrink-0 object-contain" />
              <div>
                <h2 className="text-[17px] font-semibold">{s.title}</h2>
                <p className="mt-1 text-[15px] leading-[21px] text-mk-ink2">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[13px] text-mk-ink3">{firm.legalName} · {firm.city}</p>
      </main>
    </div>
  );
}
