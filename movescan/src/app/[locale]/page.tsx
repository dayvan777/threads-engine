import {
  ArrowRight, ArrowUpRight, Check, Clock, Euro, Fingerprint, LayoutList, Minus, Plus, Share2, Smartphone,
  Trash2, Truck, UserX, Users, Video, ScanSearch, ListChecks,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { HeroStage, Ring } from "@/components/landing/HeroVisual";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent, priceGuideDE } from "@/domain/totals";
import { fmt, formatNumber, getDictionary, isLocale } from "@/lib/i18n";

const STEP_ICONS = [Video, ScanSearch, ListChecks];
const PRIVACY_ICONS = [Smartphone, Trash2, UserX, Fingerprint];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-lime">
      <span className="h-px w-6 bg-lime/60" />
      {children}
    </p>
  );
}

function H2({ children, accent }: { children: ReactNode; accent?: string }) {
  return (
    <h2 className="mt-5 max-w-3xl text-[2.25rem] font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-5xl lg:text-[3.5rem]">
      {children}
      {accent && <span className="font-serif font-normal italic tracking-[-0.01em] text-white/70"> {accent}</span>}
    </h2>
  );
}

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-7 ${className}`}>
      {children}
    </div>
  );
}

function CardHead({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div>
      <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-lime">{icon}</span>
      <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-white/55">{text}</p>
    </div>
  );
}

export default async function Landing({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const L = t.landing;
  const B = L.bento;
  const items = sampleInventory(locale);
  const totals = computeTotals(items);
  const price = priceGuideDE(totals);
  const load = loadPercent(totals);
  const scan = `/${locale}/scan`;
  const living = items.filter((it) => it.room === items[0]?.room);
  const [fInv, fVol, fVeh, fCrew, fPrice, fShare] = L.features;

  return (
    <div className="bg-night text-white">
      <div className="absolute inset-x-0 top-0 z-40">
        <SiteNav locale={locale} t={t} dark />
      </div>

      <main>
        {/* ───────── HERO ───────── */}
        <section className="ms-grain relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-40 -top-40 size-[640px] rounded-full bg-lime/20 blur-[140px]" />
            <div className="absolute -right-40 top-20 size-[560px] rounded-full bg-cyan-400/15 blur-[140px]" />
            <div className="absolute bottom-0 left-1/3 size-[480px] rounded-full bg-violet-500/15 blur-[140px]" />
            <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_60%_55%_at_50%_35%,#000_30%,transparent_100%)]" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 pb-28 pt-32 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:pb-32 lg:pt-36">
            <div className="text-center lg:text-left">
              <p className="ms-glass inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-sm text-white/80">
                <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-ink-950">{L.badge}</span>
                {L.badgeText}
              </p>
              <h1 className="mt-7 text-[2.9rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance sm:text-7xl lg:text-[4.6rem]">
                {L.titleLead}{" "}
                <span className="bg-gradient-to-r from-lime via-[#bef264] to-cyan-300 bg-clip-text pr-1 font-serif font-normal italic tracking-[-0.02em] text-transparent">
                  {L.titleAccent}
                </span>
              </h1>
              <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-white/60 lg:mx-0">{L.lead}</p>
              <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link
                  href={scan}
                  className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-lime px-7 text-[17px] font-semibold text-ink-950 shadow-[0_0_40px_-6px_rgba(163,230,53,0.65)] transition-[background-color,box-shadow] hover:bg-[#b5f04a] hover:shadow-[0_0_60px_-4px_rgba(163,230,53,0.8)]"
                >
                  {L.cta}
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link href="#how" className="ms-glass inline-flex h-14 items-center justify-center rounded-full px-7 text-[17px] font-medium text-white hover:bg-white/10">
                  {L.ctaSecondary}
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/55 lg:justify-start">
                {L.checks.map((c) => (
                  <li key={c} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-lime" aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <HeroStage t={t} locale={locale} items={items} totals={totals} />
          </div>
        </section>

        {/* ───────── FACTS ───────── */}
        <section className="border-y border-white/10 bg-night-900">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 sm:px-6 lg:grid-cols-4">
            {L.facts.map((f, i) => (
              <div key={f.label} className={`py-9 lg:px-8 ${i > 0 ? "lg:border-l lg:border-white/10" : ""} ${i % 2 ? "pl-5 lg:pl-8" : ""}`}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="tabular font-serif text-5xl italic tracking-tight text-white">{f.value}</dd>
                <dd className="mt-2 text-sm leading-snug text-white/50">{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ───────── HOW ───────── */}
        <section id="how" className="relative">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
            <Eyebrow>{L.howEyebrow}</Eyebrow>
            <H2>{L.howTitle}</H2>
            <p className="mt-5 max-w-xl text-lg text-white/55">{L.howLead}</p>
            <ol className="mt-14 grid gap-4 md:grid-cols-3">
              {L.steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? Video;
                return (
                  <li key={s.title}>
                    <Card className="h-full">
                      <div className="flex items-start justify-between">
                        <span className="font-serif text-7xl italic leading-none text-white/15">0{i + 1}</span>
                        <span className="grid size-11 place-items-center rounded-2xl bg-lime text-ink-950">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                      </div>
                      <h3 className="mt-10 text-xl font-semibold tracking-tight">{s.title}</h3>
                      <p className="mt-2 leading-relaxed text-white/55">{s.text}</p>
                    </Card>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ───────── BENTO RESULT ───────── */}
        <section id="result" className="relative overflow-hidden border-t border-white/10">
          <div className="pointer-events-none absolute right-0 top-40 size-[520px] rounded-full bg-lime/10 blur-[140px]" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
            <Eyebrow>{B.eyebrow}</Eyebrow>
            <H2 accent={B.accent}>{B.title}</H2>

            <div className="mt-14 grid gap-4 md:grid-cols-6" aria-label={L.mock.sample}>
              {/* volume + load */}
              <Card className="md:col-span-4">
                <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
                      {fVol!.title} · {L.mock.sample}
                    </p>
                    <p className="tabular mt-3 text-7xl font-semibold tracking-[-0.05em] sm:text-8xl">
                      {formatNumber(totals.volumeM3, locale)}
                      <span className="ml-2 font-serif text-4xl font-normal italic text-white/45">m³</span>
                    </p>
                    <p className="mt-3 text-white/55">
                      {fmt(L.mock.items, { n: totals.itemCount })} · {formatNumber(totals.weightKg, locale, 0)} kg
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <Ring value={load} size={112} stroke={10} />
                      <span className="tabular absolute inset-0 grid place-items-center text-2xl font-semibold">{load}%</span>
                    </div>
                    <div>
                      <p className="text-sm text-white/45">{B.load}</p>
                      <p className="font-semibold">{t.result.vehicles[totals.vehicle]}</p>
                    </div>
                  </div>
                </div>
                <p className="mt-8 max-w-md text-[15px] leading-relaxed text-white/50">{fVol!.text}</p>
              </Card>

              {/* inventory */}
              <Card className="md:col-span-2 md:row-span-2">
                <CardHead icon={<LayoutList className="size-5" />} title={fInv!.title} text={fInv!.text} />
                <ul className="mt-6 divide-y divide-white/10 border-t border-white/10 text-sm">
                  {living.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 py-3">
                      <span className="tabular w-7 text-white/40">{it.qty}×</span>
                      <span className="min-w-0 flex-1 truncate">{it.name}</span>
                      <span className="tabular text-white/50">{formatNumber(it.qty * it.volumeM3, locale)} m³</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-white/40">{fmt(L.mock.more, { n: totals.itemCount - living.reduce((n, it) => n + it.qty, 0) })}</p>
              </Card>

              {/* vehicle */}
              <Card className="md:col-span-2">
                <CardHead icon={<Truck className="size-5" />} title={fVeh!.title} text={fVeh!.text} />
                <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-lime to-cyan-300" style={{ width: `${load}%` }} />
                </div>
                <p className="mt-2 text-xs text-white/45">{fmt(L.mock.load, { p: load })}</p>
              </Card>

              {/* crew */}
              <Card className="md:col-span-2">
                <CardHead icon={<Users className="size-5" />} title={fCrew!.title} text={fCrew!.text} />
                <p className="tabular mt-6 text-3xl font-semibold tracking-tight">
                  {totals.helpers} <span className="text-white/40">×</span> {formatNumber(totals.crewHours, locale)} h
                </p>
              </Card>

              {/* price */}
              <Card className="md:col-span-3">
                <CardHead icon={<Euro className="size-5" />} title={fPrice!.title} text={fPrice!.text} />
                <p className="tabular mt-6 text-5xl font-semibold tracking-[-0.04em]">
                  {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} €
                </p>
                <div className="relative mt-5 h-2 rounded-full bg-white/10">
                  <div className="absolute inset-y-0 left-[22%] right-[30%] rounded-full bg-gradient-to-r from-lime/70 to-lime" />
                </div>
                <p className="mt-2 text-xs text-white/40">{t.result.priceNote}</p>
              </Card>

              {/* share */}
              <Card className="md:col-span-3">
                <CardHead icon={<Share2 className="size-5" />} title={fShare!.title} text={fShare!.text} />
                <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4">
                  <div>
                    <p className="text-xs text-white/45">{t.share.by}</p>
                    <p className="tabular text-2xl font-semibold">{fmt(t.share.title, { volume: formatNumber(totals.volumeM3, locale) })}</p>
                  </div>
                  <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink-950">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    {B.shareCta}
                  </span>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* ───────── COMPARE ───────── */}
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
            <Eyebrow>{L.compareEyebrow}</Eyebrow>
            <H2>{L.compareTitle}</H2>
            <div className="mt-12 overflow-hidden rounded-[1.75rem] border border-white/10">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b border-white/10">
                    {L.compareHead.map((h, i) => (
                      <th key={i} scope="col" className={`px-4 py-5 font-semibold sm:px-7 ${i === 2 ? "bg-lime text-ink-950" : "text-white/60"} ${i === 0 ? "w-[22%]" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {L.compareRows.map(([k, a, b]) => (
                    <tr key={k} className="border-b border-white/10 last:border-0">
                      <th scope="row" className="px-4 py-5 align-top font-medium text-white/45 sm:px-7">{k}</th>
                      <td className="px-4 py-5 align-top text-white/55 sm:px-7">
                        <span className="flex gap-2"><Minus className="mt-1 size-4 shrink-0 text-white/30" aria-hidden="true" />{a}</span>
                      </td>
                      <td className="bg-lime/[0.07] px-4 py-5 align-top font-medium sm:px-7">
                        <span className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-lime" aria-hidden="true" />{b}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ───────── PRIVACY ───────── */}
        <section id="privacy" className="ms-grain relative overflow-hidden border-t border-white/10 bg-night-900">
          <div className="pointer-events-none absolute -left-32 bottom-0 size-[480px] rounded-full bg-cyan-400/10 blur-[140px]" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
            <Eyebrow>{L.privacyEyebrow}</Eyebrow>
            <H2>{L.privacyTitle}</H2>
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {L.privacyPoints.map((p, i) => {
                const Icon = PRIVACY_ICONS[i] ?? Smartphone;
                return (
                  <Card key={p.title}>
                    <Icon className="size-6 text-lime" aria-hidden="true" />
                    <h3 className="mt-8 font-semibold">{p.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-white/50">{p.text}</p>
                  </Card>
                );
              })}
            </div>
            <Link href={`/${locale}/datenschutz`} className="mt-10 inline-flex min-h-11 items-center gap-2 font-medium text-lime underline-offset-4 hover:underline">
              {L.privacyLink}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* ───────── PARTNERS ───────── */}
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
            <Card className="grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <Eyebrow>{L.partnersEyebrow}</Eyebrow>
                <H2>{L.partnersTitle}</H2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/55">{L.partnersText}</p>
                <Link href={`/${locale}/providers`} className="mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-ink-950 hover:bg-white/90">
                  {L.partnersCta}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="space-y-3">
                {L.partnersPoints.map((p, i) => {
                  const Icon = [Euro, Clock, LayoutList][i] ?? Check;
                  return (
                    <li key={p} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/30 p-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime/15 text-lime">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-medium">{p}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>
        </section>

        {/* ───────── FAQ ───────── */}
        <section id="faq" className="border-t border-white/10">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:px-6 sm:py-32 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <Eyebrow>FAQ</Eyebrow>
              <H2>{L.faqTitle}</H2>
            </div>
            <div className="divide-y divide-white/10 border-y border-white/10">
              {L.faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 transition-[transform,background-color] duration-200 group-open:rotate-45 group-open:bg-lime group-open:text-ink-950">
                      <Plus className="size-4" aria-hidden="true" />
                    </span>
                  </summary>
                  <p className="pb-7 pr-12 leading-relaxed text-white/55">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── FINAL CTA ───────── */}
        <section className="px-5 pb-24 sm:px-6">
          <div className="ms-grain relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] border border-white/10 px-6 py-20 text-center sm:py-28">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute -bottom-48 left-1/2 h-96 w-[820px] -translate-x-1/2 rounded-full bg-lime/30 blur-[120px]" />
              <div className="absolute -top-40 right-0 size-80 rounded-full bg-violet-500/20 blur-[120px]" />
            </div>
            <h2 className="relative text-5xl font-semibold tracking-[-0.045em] text-balance sm:text-7xl">
              {L.finalTitle.split(" ").slice(0, -2).join(" ")}{" "}
              <span className="font-serif font-normal italic text-lime">{L.finalTitle.split(" ").slice(-2).join(" ")}</span>
            </h2>
            <p className="relative mt-5 text-lg text-white/60">{L.finalText}</p>
            <Link
              href={scan}
              className="relative mt-10 inline-flex h-14 items-center gap-2 rounded-full bg-lime px-8 text-[17px] font-semibold text-ink-950 shadow-[0_0_50px_-6px_rgba(163,230,53,0.7)] hover:bg-[#b5f04a]"
            >
              {L.cta}
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter locale={locale} t={t} dark />
    </div>
  );
}
