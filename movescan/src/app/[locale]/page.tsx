import {
  ArrowRight, ArrowUpRight, Check, CircleCheck, CircleX, Fingerprint, ListChecks, Minus, Plus, ScanSearch, Smartphone, Trash2, UserX, Video,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { CameraView } from "@/components/landing/CameraView";
import { PhoneDemo, detectionsFor } from "@/components/landing/HeroVisual";
import { StickyCta } from "@/components/landing/StickyCta";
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
    <h2 className={`mt-4 max-w-3xl font-display font-semibold text-[2.3rem] leading-[1.05] tracking-[-0.035em] text-balance sm:text-5xl lg:text-[3.6rem] ${className}`}>
      {children}
    </h2>
  );
}

/** Example frame for the filming tips: the sample room with viewfinder corners, optionally degraded. */
function TipShot({ filter = "", className = "" }: { filter?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-night-700 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative example frame */}
      <img src="/scan/room.webp" alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover object-[50%_52%] ${filter}`} />
      <span className="pointer-events-none absolute inset-3 sm:inset-4">
        <span className="absolute left-0 top-0 size-5 rounded-tl-lg border-l-2 border-t-2 border-white" />
        <span className="absolute right-0 top-0 size-5 rounded-tr-lg border-r-2 border-t-2 border-white" />
        <span className="absolute bottom-0 left-0 size-5 rounded-bl-lg border-b-2 border-l-2 border-white" />
        <span className="absolute bottom-0 right-0 size-5 rounded-br-lg border-b-2 border-r-2 border-white" />
      </span>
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
  const [fInv, fVol, fVeh, , fPrice] = L.features;
  const tips = L.tips;

  return (
    <div className="bg-night text-text">
      <MotionObserver />
      <StickyCta href={scan} label={L.cta} watchId="hero-cta" />
      <div className="absolute inset-x-0 top-0 z-40">
        <SiteNav locale={locale} t={t} />
      </div>

      <main>
        {/* ───────── HERO: one phone tells the story, text stays still (Cal AI pattern) ───────── */}
        <section className="relative">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-16 pt-[4.75rem] sm:px-6 sm:pt-32 lg:grid-cols-[1fr_1fr] lg:gap-10 lg:pb-28">
            <div className="order-2 text-center lg:order-1 lg:text-left">
              <Label className="ms-rise hidden lg:block">{L.eyebrow}</Label>
              <h1 className="ms-rise font-display font-semibold text-[3.1rem] leading-[0.95] tracking-[-0.035em] sm:text-[4.8rem] lg:mt-6 lg:text-[5.6rem]" style={d(80)}>
                <span className="block">{L.titleLead}</span>
                <span className="block">{L.titleAccent}</span>
              </h1>
              <p className="ms-rise mx-auto mt-7 hidden max-w-md text-lg leading-relaxed text-white/60 sm:block lg:mx-0" style={d(180)}>{L.lead}</p>
              <div className="ms-rise mt-6 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:justify-center lg:justify-start" style={d(260)}>
                <Link id="hero-cta" href={scan} className={`${pill} group bg-cream text-black hover:bg-white`}>
                  {L.cta}
                  <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link href="#how" className={`${pill} border border-white/15 text-white hover:bg-white/[0.06] max-sm:hidden`}>
                  {L.ctaSecondary}
                </Link>
              </div>
              <p className="ms-rise mt-4 text-sm text-white/45 lg:hidden" style={d(340)}>{L.ctaNote}</p>
              <ul className="ms-rise mt-8 hidden flex-wrap gap-x-6 gap-y-2 text-sm text-white/45 lg:flex" style={d(340)}>
                {L.checks.map((c) => (
                  <li key={c} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-sand" strokeWidth={1.75} aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="ms-rise order-1 flex justify-center lg:order-2" style={d(150)}>
              <PhoneDemo t={t} locale={locale} items={items} totals={totals} price={price} className="h-[min(52svh,500px)] sm:h-[560px] lg:h-[min(82vh,720px)]" />
            </div>
          </div>
        </section>

        {/* ───────── HOW + FILMING TIPS (Calo pattern: good vs. bad frame) ───────── */}
        <section id="how" className="border-t border-white/[0.07]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-16">
            <div data-reveal>
              <Label>{L.howEyebrow}</Label>
              <H2 className="lg:text-5xl">{L.howTitle}</H2>
              <p className="mt-5 max-w-md text-lg text-white/55">{L.howLead}</p>
              <ol className="mt-10 space-y-6">
                {L.steps.map((s, i) => {
                  const Icon = STEP_ICONS[i] ?? Video;
                  return (
                    <li key={s.title} className="flex gap-4">
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-night-800">
                        <Icon className="size-5 text-sand" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-lg">{s.title}</h3>
                        <p className="mt-1 leading-relaxed text-white/50">{s.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <figure data-reveal style={d(120)} className="rounded-[2rem] bg-night-800 p-4 sm:p-6">
              <figcaption className="px-1 pb-4 pt-1">
                <p className="text-lg">{tips.title}</p>
                <p className="mt-1 text-sm text-white/50">{tips.hint}</p>
              </figcaption>
              <TipShot className="aspect-[4/3]" />
              <p className="mt-3 flex items-center gap-2 px-1 text-[15px]">
                <CircleCheck className="size-5 text-sand" strokeWidth={1.8} aria-hidden="true" />
                {tips.good}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {tips.bad.map((b, i) => (
                  <div key={b}>
                    <TipShot className="aspect-[4/3]" filter={i === 0 ? "scale-110 blur-[5px]" : "brightness-[0.22] saturate-50"} />
                    <p className="mt-2.5 flex items-center gap-1.5 px-1 text-sm text-white/70">
                      <CircleX className="size-4 shrink-0 text-danger" strokeWidth={1.8} aria-hidden="true" />
                      {b}
                    </p>
                  </div>
                ))}
              </div>
            </figure>
          </div>
        </section>

        {/* ───────── RESULT: photo + one sheet, not a grid of equal tiles (Welmi pattern) ───────── */}
        <section id="result" className="border-t border-white/[0.07]">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28">
            <div data-reveal>
              <Label>{B.eyebrow}</Label>
              <H2>
                {B.title} {B.accent}
              </H2>
            </div>

            <div data-reveal style={d(120)} className="mt-12 grid overflow-hidden rounded-[2rem] bg-night-800 md:grid-cols-[1fr_1.05fr]" aria-label={L.mock.sample}>
              <div className="relative aspect-[3/4] md:aspect-auto md:min-h-[680px]">
                <CameraView detections={detectionsFor(items, locale)} live={L.mock.live} frame={L.mock.frame} chrome={false} />
              </div>

              <div className="flex flex-col p-6 sm:p-9">
                <Label>{fVol!.title} · {L.mock.sample}</Label>
                <p className="tabular mt-2 font-display text-[4.2rem] font-semibold leading-none tracking-[-0.04em] sm:text-[5.2rem]">
                  <CountUp value={totals.volumeM3} locale={locale} digits={1} delay={200} />
                  <span className="ml-2 text-3xl font-medium text-white/45">m³</span>
                </p>
                <p className="tabular mt-3 text-white/55">
                  {formatNumber(totals.weightKg, locale)} kg · {totals.itemCount} {t.result.items} · {totals.boxes} {t.result.boxes}
                </p>

                <div className="mt-8">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-xl">{t.result.vehicles[totals.vehicle]}</p>
                    <p className="tabular text-white/55">{load} %</p>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="ms-bar h-full rounded-full bg-sand" style={{ width: `${load}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-white/40">{fVeh!.title} · {fmt(L.mock.load, { p: load })}</p>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 border-y border-white/[0.08] py-5 sm:grid-cols-3">
                  <div>
                    <dt className="ms-label">{B.helpersLabel}</dt>
                    <dd className="tabular mt-1 text-2xl"><CountUp value={totals.helpers} locale={locale} /></dd>
                  </div>
                  <div>
                    <dt className="ms-label">{B.hoursLabel}</dt>
                    <dd className="tabular mt-1 text-2xl"><CountUp value={totals.crewHours} locale={locale} digits={1} /> h</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="ms-label">{fPrice!.title}</dt>
                    <dd className="tabular mt-1 whitespace-nowrap text-2xl">{formatNumber(price.lowEur, locale)}–{formatNumber(price.highEur, locale)} €</dd>
                  </div>
                </dl>

                <p className="ms-label mt-6">{fInv!.title} · {living[0]?.room}</p>
                <ul className="mt-1 divide-y divide-white/[0.07]">
                  {living.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 py-3 text-[15px]">
                      <span className="min-w-0 flex-1 truncate">{it.name}</span>
                      <span className="tabular w-8 text-right text-white/40">{it.qty}×</span>
                      <span className="tabular w-16 text-right text-white/55">{formatNumber(it.qty * it.volumeM3, locale)} m³</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-white/35">{fmt(L.mock.more, { n: totals.itemCount - living.reduce((n, it) => n + it.qty, 0) })}</p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-8">
                  <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-cream px-5 text-sm font-medium text-black">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    {B.shareCta}
                  </span>
                  <span className="text-sm text-white/45">{B.editable}</span>
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/40">{t.result.priceNote}</p>
          </div>
        </section>

        {/* ───────── COMPARE ───────── */}
        <section className="border-t border-white/[0.07]">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28">
            <div data-reveal>
              <Label>{L.compareEyebrow}</Label>
              <H2>{L.compareTitle}</H2>
            </div>
            <div data-reveal style={d(120)} className="mt-10 divide-y divide-white/[0.07] overflow-hidden rounded-[1.75rem] bg-night-800">
              <div className="hidden grid-cols-[11rem_1fr_1fr] gap-6 px-7 py-4 text-[13px] sm:grid" aria-hidden="true">
                <span />
                <span className="text-white/40">{L.compareHead[1]}</span>
                <span className="text-sand">{L.compareHead[2]}</span>
              </div>
              {L.compareRows.map(([k, a, b]) => (
                <div key={k} className="grid gap-1.5 px-5 py-4 sm:grid-cols-[11rem_1fr_1fr] sm:gap-6 sm:px-7 sm:py-5">
                  <p className="ms-label sm:text-[15px] sm:font-normal">{k}</p>
                  <p className="order-3 flex gap-2 text-sm text-white/40 sm:order-none sm:text-[15px]">
                    <Minus className="mt-0.5 size-4 shrink-0 text-white/25" aria-hidden="true" />
                    <span><span className="sr-only">{L.compareHead[1]}: </span>{a}</span>
                  </p>
                  <p className="order-2 flex gap-2 sm:order-none">
                    <Check className="mt-1 size-4 shrink-0 text-sand" strokeWidth={1.75} aria-hidden="true" />
                    <span><span className="sr-only">{L.compareHead[2]}: </span>{b}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── PRIVACY ───────── */}
        <section id="privacy" className="border-t border-white/[0.07]">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div data-reveal>
              <Label>{L.privacyEyebrow}</Label>
              <H2 className="lg:text-5xl">{L.privacyTitle}</H2>
              <Link href={`/${locale}/datenschutz`} className="group mt-8 inline-flex min-h-11 items-center gap-2 text-white/70 hover:text-white">
                {L.privacyLink}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {L.privacyPoints.map((p, i) => {
                const Icon = PRIVACY_ICONS[i] ?? Smartphone;
                return (
                  <li key={p.title} data-reveal style={d(i * 80)} className="flex gap-4">
                    <Icon className="mt-0.5 size-5 shrink-0 text-sand" strokeWidth={1.5} aria-hidden="true" />
                    <div>
                      <h3>{p.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-white/50">{p.text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ───────── PARTNERS ───────── */}
        <section className="mx-auto max-w-6xl px-5 sm:px-6">
          <div data-reveal className="grid items-end gap-10 rounded-[2rem] bg-night-800 p-7 sm:p-12 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Label>{L.partnersEyebrow}</Label>
              <H2 className="text-[2rem] sm:text-4xl lg:text-[2.75rem]">{L.partnersTitle}</H2>
              <p className="mt-5 max-w-xl leading-relaxed text-white/55">{L.partnersText}</p>
              <Link href={`/${locale}/providers`} className={`${pill} group mt-8 bg-cream text-black hover:bg-white`}>
                {L.partnersCta}
                <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {L.partnersPoints.map((p) => (
                <li key={p} className="flex items-center gap-3 py-4">
                  <Check className="size-4 shrink-0 text-sand" strokeWidth={1.75} aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ───────── FAQ ───────── */}
        <section id="faq">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1fr_1.6fr] lg:gap-10">
            <div data-reveal>
              <Label>FAQ</Label>
              <H2>{L.faqTitle}</H2>
            </div>
            <div data-reveal style={d(120)} className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {L.faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 transition-[transform,background-color,color,border-color] duration-300 group-open:rotate-45 group-open:border-sand group-open:bg-sand group-open:text-black">
                      <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </summary>
                  <p className="ms-enter pb-6 pr-12 leading-relaxed text-white/55">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── FINAL CTA ───────── */}
        <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6 sm:pb-24">
          <div data-reveal className="relative overflow-hidden rounded-[2rem]">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative backdrop */}
            <img src="/scan/room.webp" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_55%]" />
            <div className="absolute inset-0 bg-black/65" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/40" />
            <div className="relative px-5 py-20 text-center sm:py-28">
              <h2 className="mx-auto max-w-3xl font-display font-semibold text-[2.6rem] leading-[1] tracking-[-0.035em] text-balance sm:text-6xl">{L.finalTitle}</h2>
              <p className="mt-5 text-white/65">{L.finalText}</p>
              <Link href={scan} className={`${pill} group mt-8 bg-cream text-black hover:bg-white`}>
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
