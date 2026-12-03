import {
  ArrowRight, Check, Clock, Euro, Fingerprint, LayoutList, Minus, Package, Plus, Share2, Smartphone,
  Trash2, Truck, UserX, Users, Video, ScanSearch, ListChecks,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/Button";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { Phone, ResultWindow } from "@/components/landing/HeroVisual";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals } from "@/domain/totals";
import { fmt, formatNumber, getDictionary, isLocale } from "@/lib/i18n";

function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={dark ? "text-sm font-semibold text-lime" : "text-sm font-semibold text-lime-700"}>{children}</p>
  );
}

function SectionTitle({ eyebrow, title, lead, dark }: { eyebrow: string; title: string; lead?: string; dark?: boolean }) {
  return (
    <div className="max-w-2xl">
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl">{title}</h2>
      {lead && <p className={`mt-4 text-lg leading-relaxed ${dark ? "text-ink-300" : "text-ink-500"}`}>{lead}</p>}
    </div>
  );
}

const FEATURE_ICONS = [LayoutList, Package, Truck, Users, Euro, Share2];
const STEP_ICONS = [Video, ScanSearch, ListChecks];
const PRIVACY_ICONS = [Smartphone, Trash2, UserX, Fingerprint];

export default async function Landing({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const L = t.landing;
  const items = sampleInventory(locale);
  const totals = computeTotals(items);
  const scan = `/${locale}/scan`;

  return (
    <>
      <SiteNav locale={locale} t={t} />

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden bg-white">
          <div
            className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,#eef2f6_1px,transparent_1px),linear-gradient(to_bottom,#eef2f6_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-lime/20 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20 lg:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <p className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white py-1 pl-1 pr-3 text-sm text-ink-600 shadow-sm">
                <span className="rounded-full bg-ink-950 px-2 py-0.5 text-xs font-semibold text-lime">{L.badge}</span>
                {L.badgeText}
              </p>
              <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-balance text-ink-950 sm:text-6xl lg:text-[4.5rem]">
                {L.title}
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-500 sm:text-xl">{L.lead}</p>
              <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <ButtonLink href={scan} variant="dark" className="h-14 px-7 text-[17px]">
                  {L.cta}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="#how" variant="outline" className="h-14 px-7 text-[17px]">
                  {L.ctaSecondary}
                </ButtonLink>
              </div>
              <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-500">
                {L.checks.map((c) => (
                  <li key={c} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-lime-700" aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            {/* product visual */}
            <div className="relative mx-auto mt-14 flex max-w-5xl flex-col pb-16 sm:mt-20 lg:block lg:pb-24">
              <div className="order-3 mt-12 hidden sm:block lg:mt-0 lg:pl-56">
                <ResultWindow t={t} locale={locale} items={items} totals={totals} inset="lg:pl-16" />
              </div>
              <Phone
                t={t}
                locale={locale}
                items={items}
                className="order-1 mx-auto w-[min(300px,82vw)] sm:w-[280px] lg:absolute lg:bottom-8 lg:left-0 lg:w-[264px]"
              />
              <div className="relative order-2 mx-auto -mt-20 w-[min(320px,88vw)] rounded-2xl border border-ink-200 bg-white p-5 shadow-[0_24px_48px_-20px_rgba(10,18,32,0.35)] sm:hidden" aria-hidden="true">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-ink-500">{t.landing.mock.volume}</p>
                  <span className="rounded-full bg-lime-100 px-2 py-0.5 text-[11px] font-semibold text-lime-700">{t.landing.mock.sample}</span>
                </div>
                <p className="tabular mt-1 text-4xl font-semibold tracking-tight">{formatNumber(totals.volumeM3, locale)} m³</p>
                <p className="mt-2 border-t border-ink-200 pt-2 text-sm text-ink-600">
                  {t.result.vehicles[totals.vehicle]} · {fmt(t.result.helpers, { n: totals.helpers })} · {fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FACTS */}
        <section className="border-y border-ink-200 bg-paper">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-ink-200 px-4 sm:px-6 lg:grid-cols-4 lg:divide-x">
            {L.facts.map((f) => (
              <div key={f.label} className="px-2 py-8 lg:px-8">
                <dt className="sr-only">{f.label}</dt>
                <dd className="tabular text-3xl font-semibold tracking-tight text-ink-950">{f.value}</dd>
                <dd className="mt-1 text-sm leading-snug text-ink-500">{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* HOW */}
        <section id="how" className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <SectionTitle eyebrow={L.howEyebrow} title={L.howTitle} lead={L.howLead} />
            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {L.steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? Video;
                return (
                  <li key={s.title} className="relative rounded-2xl border border-ink-200 bg-paper p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid size-11 place-items-center rounded-xl bg-ink-950 text-lime">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-sm text-ink-400">0{i + 1}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold">{s.title}</h3>
                    <p className="mt-2 leading-relaxed text-ink-500">{s.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* FEATURES */}
        <section id="result" className="border-t border-ink-200 bg-paper">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <SectionTitle eyebrow={L.featuresEyebrow} title={L.featuresTitle} lead={L.featuresLead} />
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:grid-cols-2 lg:grid-cols-3">
              {L.features.map((f, i) => {
                const Icon = FEATURE_ICONS[i] ?? Package;
                return (
                  <div key={f.title} className="bg-white p-7">
                    <span className="grid size-10 place-items-center rounded-lg bg-lime-100 text-lime-700">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-semibold">{f.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{f.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* COMPARE */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <SectionTitle eyebrow={L.compareEyebrow} title={L.compareTitle} />
            <div className="mt-10 overflow-hidden rounded-2xl border border-ink-200">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b border-ink-200 bg-paper">
                    {L.compareHead.map((h, i) => (
                      <th key={i} scope="col" className={`px-4 py-4 font-semibold sm:px-6 ${i === 2 ? "bg-ink-950 text-white" : ""} ${i === 0 ? "w-[22%]" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {L.compareRows.map(([k, a, b]) => (
                    <tr key={k} className="border-b border-ink-200 last:border-0">
                      <th scope="row" className="px-4 py-4 align-top font-medium text-ink-500 sm:px-6">{k}</th>
                      <td className="px-4 py-4 align-top text-ink-600 sm:px-6">
                        <span className="flex gap-2"><Minus className="mt-1 size-4 shrink-0 text-ink-400" aria-hidden="true" />{a}</span>
                      </td>
                      <td className="bg-lime-50 px-4 py-4 align-top font-medium text-text sm:px-6">
                        <span className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-lime-700" aria-hidden="true" />{b}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* PRIVACY */}
        <section id="privacy" className="bg-ink-950 text-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <SectionTitle eyebrow={L.privacyEyebrow} title={L.privacyTitle} dark />
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {L.privacyPoints.map((p, i) => {
                const Icon = PRIVACY_ICONS[i] ?? Smartphone;
                return (
                  <div key={p.title} className="border-t border-white/10 pt-6">
                    <Icon className="size-6 text-lime" aria-hidden="true" />
                    <h3 className="mt-4 font-semibold">{p.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-400">{p.text}</p>
                  </div>
                );
              })}
            </div>
            <Link href={`/${locale}/datenschutz`} className="mt-12 inline-flex min-h-11 items-center gap-2 font-medium text-lime underline-offset-4 hover:underline">
              {L.privacyLink}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* PARTNERS */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="grid items-center gap-10 rounded-3xl border border-ink-200 bg-paper p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <Eyebrow>{L.partnersEyebrow}</Eyebrow>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl">{L.partnersTitle}</h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-500">{L.partnersText}</p>
                <ButtonLink href={`/${locale}/providers`} variant="dark" className="mt-8">
                  {L.partnersCta}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </ButtonLink>
              </div>
              <ul className="space-y-3">
                {L.partnersPoints.map((p, i) => {
                  const Icon = [Euro, Clock, LayoutList][i] ?? Check;
                  return (
                    <li key={p} className="flex items-center gap-4 rounded-2xl border border-ink-200 bg-white p-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-medium">{p}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-ink-200 bg-paper">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">{L.faqTitle}</h2>
            <div className="divide-y divide-ink-200 border-y border-ink-200">
              {L.faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="size-5 shrink-0 text-ink-500 transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
                  </summary>
                  <p className="pb-6 pr-10 leading-relaxed text-ink-500">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-6 py-16 text-center text-white sm:px-12 sm:py-20">
              <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[700px] -translate-x-1/2 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
              <h2 className="relative text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">{L.finalTitle}</h2>
              <p className="relative mt-4 text-lg text-ink-300">{L.finalText}</p>
              <ButtonLink href={scan} className="relative mt-9 h-14 px-8 text-[17px]">
                {L.cta}
                <ArrowRight className="size-5" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter locale={locale} t={t} />
    </>
  );
}
