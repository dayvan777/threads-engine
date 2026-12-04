import {
  ArrowRight, ArrowUpRight, Check, Fingerprint, ListChecks, Minus, Plus, ScanSearch, Smartphone, Trash2, UserX, Video,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { HeroPanel, Ring } from "@/components/landing/HeroVisual";
import { CountUp } from "@/components/motion/CountUp";
import { MotionObserver } from "@/components/motion/MotionObserver";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent, priceGuideDE } from "@/domain/totals";
import { fmt, formatNumber, getDictionary, isLocale } from "@/lib/i18n";

const STEP_ICONS = [Video, ScanSearch, ListChecks];
const PRIVACY_ICONS = [Smartphone, Trash2, UserX, Fingerprint];
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`ms-label ${className}`}>{children}</p>;
}

function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`mt-4 max-w-3xl font-serif text-[2.6rem] leading-[1.02] tracking-[-0.015em] text-balance sm:text-6xl lg:text-[4.25rem] ${className}`}>
      {children}
    </h2>
  );
}

function Tile({ className = "", delay = 0, children }: { className?: string; delay?: number; children: ReactNode }) {
  return (
    <div data-reveal style={d(delay)} className={`ms-tile overflow-hidden p-6 sm:p-7 ${className}`}>
      {children}
    </div>
  );
}

const pill = "inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 sm:px-7 text-[16px] font-medium transition-[background-color,transform] duration-200 active:scale-[0.98]";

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
    <div className="bg-night text-text">
      <MotionObserver />
      <div className="absolute inset-x-0 top-0 z-40">
        <SiteNav locale={locale} t={t} />
      </div>

      <main>
        {/* ───────── HERO ───────── */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_70%_60%_at_20%_0%,rgba(232,189,140,0.10),transparent_70%)]" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-28 sm:px-6 sm:pt-36 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pb-28">
            <div>
              <Label className="ms-rise flex items-center gap-2.5">
                <span className="size-1.5 rounded-full bg-sand" />
                {L.eyebrow}
              </Label>
              <h1 className="ms-rise mt-6 font-serif text-[4.4rem] leading-[0.92] tracking-[-0.02em] sm:text-[6.5rem] lg:text-[7.4rem]" style={d(80)}>
                <span className="block">{L.titleLead}</span>
                <span className="block text-white/40">{L.titleAccent}</span>
              </h1>
              <p className="ms-rise mt-8 max-w-md text-lg font-light leading-relaxed text-white/60" style={d(180)}>{L.lead}</p>
              <div className="ms-rise mt-10 flex flex-col gap-3 sm:flex-row" style={d(260)}>
                <Link href={scan} className={`${pill} group bg-cream text-black hover:bg-white`}>
                  {L.cta}
                  <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link href="#how" className={`${pill} border border-white/15 text-white hover:bg-white/[0.06]`}>
                  {L.ctaSecondary}
                </Link>
              </div>
              <ul className="ms-rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/45" style={d(340)}>
                {L.checks.map((c) => (
                  <li key={c} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-sand" strokeWidth={1.75} aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <HeroPanel t={t} locale={locale} items={items} totals={totals} />
          </div>
        </section>

        {/* ───────── FACTS ───────── */}
        <section className="border-y border-white/[0.07]">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 sm:px-6 lg:grid-cols-4">
            {L.facts.map((f, i) => (
              <div key={f.label} data-reveal style={d(i * 90)} className={`py-10 lg:px-8 ${i > 0 ? "lg:border-l lg:border-white/[0.07]" : ""} ${i % 2 ? "pl-5 lg:pl-8" : ""}`}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="tabular whitespace-nowrap text-[2.6rem] font-extralight leading-none tracking-[-0.04em] sm:text-6xl">{f.value}</dd>
                <dd className="mt-3 max-w-[15rem] text-sm leading-snug text-white/45">{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ───────── HOW ───────── */}
        <section id="how">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-36">
            <div data-reveal>
              <Label>{L.howEyebrow}</Label>
              <H2>{L.howTitle}</H2>
              <p className="mt-6 max-w-lg text-lg font-light text-white/55">{L.howLead}</p>
            </div>
            <ol className="mt-16 grid gap-3 md:grid-cols-3">
              {L.steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? Video;
                return (
                  <li key={s.title} className="flex">
                    <Tile delay={i * 120} className="flex min-h-[210px] w-full flex-col justify-between gap-10 md:min-h-[280px]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs tracking-[0.2em] text-sand">0{i + 1}</span>
                        <Icon className="size-6 text-white/60" strokeWidth={1.4} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-light tracking-tight">{s.title}</h3>
                        <p className="mt-2 leading-relaxed text-white/50">{s.text}</p>
                      </div>
                    </Tile>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ───────── RESULT DASHBOARD ───────── */}
        <section id="result" className="border-t border-white/[0.07]">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-36">
            <div data-reveal>
              <Label>{B.eyebrow}</Label>
              <H2>
                {B.title} <span className="text-white/40">{B.accent}</span>
              </H2>
            </div>

            <div className="mt-16 grid gap-3 md:grid-cols-12" aria-label={L.mock.sample}>
              {/* volume ring */}
              <Tile className="flex flex-col items-center justify-between text-center md:col-span-6 md:row-span-2">
                <Label className="self-start">{fVol!.title} · {L.mock.sample}</Label>
                <div className="relative my-8">
                  <Ring value={load} size={248} stroke={5} delay={300} />
                  <div className="absolute inset-0 grid place-items-center">
                    <div>
                      <p className="tabular text-7xl font-extralight leading-none tracking-[-0.05em]">
                        <CountUp value={totals.volumeM3} locale={locale} digits={1} delay={200} />
                      </p>
                      <p className="mt-3 text-lg font-light text-white/45">m³</p>
                    </div>
                  </div>
                </div>
                <dl className="grid w-full grid-cols-3 border-t border-white/[0.07] pt-5 text-left">
                  <div>
                    <dt className="ms-label">{t.result.weight}</dt>
                    <dd className="tabular mt-1.5 text-2xl font-light">
                      <CountUp value={totals.weightKg} locale={locale} /> <span className="text-sm text-white/45">kg</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="ms-label">{t.result.items}</dt>
                    <dd className="tabular mt-1.5 text-2xl font-light"><CountUp value={totals.itemCount} locale={locale} /></dd>
                  </div>
                  <div>
                    <dt className="ms-label">{t.result.boxes}</dt>
                    <dd className="tabular mt-1.5 text-2xl font-light"><CountUp value={totals.boxes} locale={locale} /></dd>
                  </div>
                </dl>
              </Tile>

              {/* vehicle */}
              <Tile delay={100} className="md:col-span-6">
                <Label>{fVeh!.title}</Label>
                <p className="mt-3 text-3xl font-light tracking-tight sm:text-4xl">{t.result.vehicles[totals.vehicle]}</p>
                <div className="mt-8 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                  <div className="ms-bar h-full rounded-full bg-sand" style={{ width: `${load}%` }} />
                </div>
                <div className="mt-3 flex justify-between text-sm text-white/45">
                  <span>{fmt(L.mock.load, { p: load })}</span>
                  <span className="tabular">{load}%</span>
                </div>
              </Tile>

              {/* crew */}
              <Tile delay={180} className="md:col-span-3">
                <Label>{B.helpersLabel}</Label>
                <p className="tabular mt-6 text-6xl font-extralight tracking-[-0.04em]"><CountUp value={totals.helpers} locale={locale} /></p>
                <p className="mt-2 text-sm text-white/45">{fCrew!.title}</p>
              </Tile>
              <Tile delay={240} className="md:col-span-3">
                <Label>{B.hoursLabel}</Label>
                <p className="tabular mt-6 text-6xl font-extralight tracking-[-0.04em]">
                  <CountUp value={totals.crewHours} locale={locale} digits={1} /><span className="ml-1 text-2xl text-white/45">h</span>
                </p>
                <p className="mt-2 text-sm text-white/45">{t.result.crew} · {fmt(t.result.helpers, { n: totals.helpers })}</p>
              </Tile>

              {/* price */}
              <Tile className="md:col-span-7">
                <Label>{fPrice!.title}</Label>
                <p className="tabular mt-6 text-6xl font-extralight tracking-[-0.045em] sm:text-7xl">
                  <CountUp value={price.lowEur} locale={locale} />–<CountUp value={price.highEur} locale={locale} />
                  <span className="ml-2 text-3xl text-white/45">€</span>
                </p>
                <div className="relative mt-8 h-1 rounded-full bg-white/[0.08]">
                  <div className="absolute inset-y-0 left-[22%] right-[30%]">
                    <div className="ms-bar h-full rounded-full bg-gradient-to-r from-sand/50 to-sand" />
                  </div>
                </div>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-white/40">{t.result.priceNote}</p>
              </Tile>

              {/* inventory */}
              <Tile delay={120} className="md:col-span-5 md:row-span-2">
                <Label>{fInv!.title} · {living[0]?.room}</Label>
                <ul className="mt-5 divide-y divide-white/[0.07]">
                  {living.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 py-3.5 text-[15px]">
                      <span className="tabular w-7 text-white/35">{it.qty}×</span>
                      <span className="min-w-0 flex-1 truncate font-light">{it.name}</span>
                      <span className="tabular text-white/45">{formatNumber(it.qty * it.volumeM3, locale)} m³</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-white/35">{fmt(L.mock.more, { n: totals.itemCount - living.reduce((n, it) => n + it.qty, 0) })}</p>
              </Tile>

              {/* share */}
              <Tile delay={60} className="md:col-span-7">
                <Label>{fShare!.title}</Label>
                <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl bg-black p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="text-xs text-white/40">{t.share.by}</p>
                    <p className="tabular mt-1 text-2xl font-light">{fmt(t.share.title, { volume: formatNumber(totals.volumeM3, locale) })}</p>
                  </div>
                  <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-medium text-black">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    {B.shareCta}
                  </span>
                </div>
              </Tile>
            </div>
          </div>
        </section>

        {/* ───────── COMPARE ───────── */}
        <section className="border-t border-white/[0.07]">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-36">
            <div data-reveal>
              <Label>{L.compareEyebrow}</Label>
              <H2>{L.compareTitle}</H2>
            </div>
            <ul data-reveal style={d(120)} className="mt-12 space-y-2.5 sm:hidden">
              {L.compareRows.map(([k, a, b]) => (
                <li key={k} className="ms-tile p-5">
                  <p className="ms-label">{k}</p>
                  <p className="mt-3 flex gap-2 font-light text-white/40"><Minus className="mt-1 size-4 shrink-0 text-white/25" aria-hidden="true" /><span><span className="sr-only">{L.compareHead[1]}: </span>{a}</span></p>
                  <p className="mt-2 flex gap-2"><Check className="mt-1 size-4 shrink-0 text-sand" strokeWidth={1.75} aria-hidden="true" /><span><span className="sr-only">{L.compareHead[2]}: </span>{b}</span></p>
                </li>
              ))}
            </ul>
            <div data-reveal style={d(120)} className="mt-14 hidden overflow-hidden rounded-[1.75rem] bg-night-800 sm:block">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b border-white/[0.07]">
                    {L.compareHead.map((h, i) => (
                      <th key={i} scope="col" className={`px-4 py-5 text-[11px] font-medium uppercase tracking-[0.16em] sm:px-7 ${i === 2 ? "bg-white/[0.04] text-sand" : "text-white/40"} ${i === 0 ? "w-[22%]" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {L.compareRows.map(([k, a, b]) => (
                    <tr key={k} className="border-b border-white/[0.07] last:border-0">
                      <th scope="row" className="px-4 py-5 align-top font-normal text-white/40 sm:px-7">{k}</th>
                      <td className="px-4 py-5 align-top font-light text-white/45 sm:px-7">
                        <span className="flex gap-2"><Minus className="mt-1 size-4 shrink-0 text-white/25" aria-hidden="true" />{a}</span>
                      </td>
                      <td className="bg-white/[0.04] px-4 py-5 align-top sm:px-7">
                        <span className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-sand" strokeWidth={1.75} aria-hidden="true" />{b}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ───────── PRIVACY ───────── */}
        <section id="privacy" className="border-t border-white/[0.07]">
          <div className="mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:px-6 sm:py-36 lg:grid-cols-[0.9fr_1.1fr]">
            <div data-reveal>
              <Label>{L.privacyEyebrow}</Label>
              <H2>{L.privacyTitle}</H2>
              <Link href={`/${locale}/datenschutz`} className="group mt-10 inline-flex min-h-11 items-center gap-2 text-white/70 hover:text-white">
                {L.privacyLink}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-x-10 sm:grid-cols-2">
              {L.privacyPoints.map((p, i) => {
                const Icon = PRIVACY_ICONS[i] ?? Smartphone;
                return (
                  <div key={p.title} data-reveal style={d(i * 100)} className="border-t border-white/[0.09] py-8">
                    <Icon className="size-6 text-sand" strokeWidth={1.4} aria-hidden="true" />
                    <h3 className="mt-6 text-lg font-normal">{p.title}</h3>
                    <p className="mt-2 font-light leading-relaxed text-white/50">{p.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ───────── PARTNERS ───────── */}
        <section className="mx-auto max-w-6xl px-5 sm:px-6">
          <div data-reveal className="ms-tile grid items-end gap-10 p-8 sm:p-14 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Label>{L.partnersEyebrow}</Label>
              <H2 className="lg:text-6xl">{L.partnersTitle}</H2>
              <p className="mt-6 max-w-xl text-lg font-light leading-relaxed text-white/55">{L.partnersText}</p>
              <Link href={`/${locale}/providers`} className={`${pill} group mt-10 bg-cream text-black hover:bg-white`}>
                {L.partnersCta}
                <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {L.partnersPoints.map((p, i) => (
                <li key={p} className="flex items-center gap-4 py-5">
                  <span className="font-mono text-xs text-sand">0{i + 1}</span>
                  <span className="font-light">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ───────── FAQ ───────── */}
        <section id="faq">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:px-6 sm:py-36 lg:grid-cols-[1fr_1.6fr]">
            <div data-reveal>
              <Label>FAQ</Label>
              <H2>{L.faqTitle}</H2>
            </div>
            <div data-reveal style={d(120)} className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {L.faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-light [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 transition-[transform,background-color,color,border-color] duration-300 group-open:rotate-45 group-open:border-sand group-open:bg-sand group-open:text-black">
                      <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </summary>
                  <p className="ms-enter pb-7 pr-12 font-light leading-relaxed text-white/55">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── FINAL CTA ───────── */}
        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-6">
          <div data-reveal className="relative overflow-hidden rounded-[2.5rem]">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative backdrop */}
            <img src="/scan/room.webp" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_55%]" />
            <div className="absolute inset-0 bg-black/65" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/40" />
            <div className="relative px-5 py-24 text-center sm:py-36">
              <h2 className="mx-auto max-w-3xl font-serif text-6xl leading-[0.95] tracking-[-0.02em] text-balance sm:text-8xl">{L.finalTitle}</h2>
              <p className="mt-6 text-lg font-light text-white/65">{L.finalText}</p>
              <Link href={scan} className={`${pill} group mt-10 bg-cream text-black hover:bg-white`}>
                {L.cta}
                <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter locale={locale} t={t} dark />
    </div>
  );
}
