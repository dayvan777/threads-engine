import {
  ArrowRight, ArrowUpRight, Check, ChevronRight, Fingerprint, Minus, Plus, Smartphone, Trash2, UserX,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { PhoneDemo, shortLabel } from "@/components/landing/HeroVisual";
import { SceneOverlay, type Mark } from "@/components/landing/SceneOverlay";
import { StickyCta } from "@/components/landing/StickyCta";
import { CountUp } from "@/components/motion/CountUp";
import { MotionObserver } from "@/components/motion/MotionObserver";
import { ROOM_PHONE, ROOM_WIDE } from "@/content/roomScene";
import { SAMPLE_SCENE, sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent, priceGuideDE } from "@/domain/totals";
import { fmt, formatNumber, getDictionary, isLocale } from "@/lib/i18n";

const PRIVACY_ICONS = [Smartphone, Trash2, UserX, Fingerprint];
/** Room tones for the composition bar: one warm family, darkest = biggest share first. */
const ROOM_TONES = ["#15120f", "#a8743c", "#d9a56e", "#ecd3b2"];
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

/** Viewfinder corners, sized in em so they scale with the card. */
function Brackets({ className = "" }: { className?: string }) {
  const c = "absolute size-6 border-white";
  return (
    <span className={`pointer-events-none absolute ${className}`}>
      <span className={`${c} left-0 top-0 rounded-tl-xl border-l-2 border-t-2`} />
      <span className={`${c} right-0 top-0 rounded-tr-xl border-r-2 border-t-2`} />
      <span className={`${c} bottom-0 left-0 rounded-bl-xl border-b-2 border-l-2`} />
      <span className={`${c} bottom-0 right-0 rounded-br-xl border-b-2 border-r-2`} />
    </span>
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
  const n = (v: number) => formatNumber(v, locale);
  const [fInv, fVol, fVeh, , fPrice] = L.features;

  // the living room = the rendered room, row by row
  const living = items.slice(0, SAMPLE_SCENE.length);
  const livingVol = living.reduce((s, it) => s + it.qty * it.volumeM3, 0);
  const rooms = [...new Set(items.map((it) => it.room))].map((room) => {
    const rs = items.filter((it) => it.room === room);
    return { room, count: rs.reduce((s, it) => s + it.qty, 0), vol: rs.reduce((s, it) => s + it.qty * it.volumeM3, 0) };
  });
  const roomTotal = rooms.reduce((s, r) => s + r.vol, 0);

  const marksWide: Mark[] = SAMPLE_SCENE.map((name, i) => ({ name, n: i + 1, label: shortLabel(items[i], locale), side: name === "lamp" ? "left" : undefined }));
  const marksPhone: Mark[] = SAMPLE_SCENE.filter((s) => s !== "plant").map((name, i) => ({ name, n: i + 1 }));
  const thumb = (i: number) => `/scan/items/${SAMPLE_SCENE[i]}.webp`;

  return (
    <div className="bg-night text-text">
      <MotionObserver />
      <StickyCta href={scan} label={L.cta} watchId="hero-cta" />
      <div className="absolute inset-x-0 top-0 z-40">
        <SiteNav locale={locale} t={t} />
      </div>

      <main>
        {/* ───────── HERO: copy stays still, one phone runs the scan (Cal AI layout, Brickit scan) ───────── */}
        <section className="relative">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-16 pt-[4.75rem] sm:px-6 sm:pt-32 lg:grid-cols-[1fr_1fr] lg:gap-10 lg:pb-24">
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
              <PhoneDemo t={t} locale={locale} totals={totals} price={price} className="h-[min(52svh,500px)] sm:h-[560px] lg:h-[min(82vh,720px)]" />
            </div>
          </div>
        </section>

        {/* ───────── WHAT THE AI SEES: full-bleed room, objects painted one by one (Home AI, Brickit) ───────── */}
        <section aria-labelledby="see-title">
          <div className="mx-auto max-w-6xl px-5 pb-10 sm:px-6 sm:pb-12" data-reveal>
            <Label>{L.see.eyebrow}</Label>
            <H2><span id="see-title">{L.see.title}</span></H2>
          </div>
          <div data-play className="relative">
            <SceneOverlay scene={ROOM_PHONE} src="/scan/room.webp" marks={marksPhone} mode="reveal" className="aspect-[4/5] sm:hidden" badge={11} />
            <SceneOverlay
              scene={ROOM_WIDE} src="/scan/room-wide.webp" marks={marksWide} mode="reveal"
              className="hidden h-[min(74vh,700px)] sm:block" badge={6.5} labelSize={7} align="bottom"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-night to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night via-night/70 to-transparent" />
            <p className="tabular absolute inset-x-0 bottom-6 mx-auto max-w-6xl px-5 text-[15px] text-white/80 sm:bottom-10 sm:px-6 sm:text-lg">
              {fmt(L.see.caption, { n: living.length, v: n(livingVol) })}
            </p>
          </div>
        </section>

        {/* ───────── HOW: three live step cards, one visual idea each (Atlas AI, Cal AI) ───────── */}
        <section id="how" className="pt-20 sm:pt-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-6" data-reveal>
            <Label>{L.howEyebrow}</Label>
            <H2>{L.howTitle}</H2>
            <p className="mt-5 max-w-md text-lg text-white/55">{L.howLead}</p>
          </div>

          <ol data-play className="mx-auto mt-10 flex max-w-6xl snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:px-6 lg:grid lg:grid-cols-3 lg:overflow-visible">
            {/* 1 · film */}
            <li data-reveal className="ms-play flex w-[84%] shrink-0 snap-center flex-col rounded-[2rem] bg-sand p-3 text-ink sm:w-[60%] lg:w-auto">
              <div className="relative aspect-[4/3.4] overflow-hidden rounded-[1.5rem] bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element -- decorative */}
                <img src="/scan/room-wide.webp" alt="" loading="lazy" className="ms-s1-pan absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/30" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                  <span className="size-1.5 animate-pulse rounded-full bg-red-500" />
                  REC <span className="ms-s1-time tabular" />
                </span>
                <Brackets className="ms-s1-lock inset-[18%_14%]" />
              </div>
              <div className="px-3 pb-4 pt-5">
                <h3 className="text-xl font-medium">1 · {L.steps[0]!.title}</h3>
                <p className="mt-2 leading-relaxed text-ink/70">{L.steps[0]!.text}</p>
                <p className="mt-3 text-sm text-ink/60">{L.tips.hint}</p>
              </div>
            </li>

            {/* 2 · the AI counts */}
            <li data-reveal style={d(100)} className="ms-play flex w-[84%] shrink-0 snap-center flex-col rounded-[2rem] bg-coal-800 p-3 sm:w-[60%] lg:w-auto">
              <div className="flex aspect-[4/3.4] flex-col rounded-[1.5rem] bg-coal-700 p-4">
                <p className="flex items-baseline gap-2">
                  <span className="ms-s2-count tabular font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-sand" />
                  <span className="text-white/60">{L.stepDemo.items}</span>
                </p>
                <div className="mt-auto grid grid-cols-3 gap-2">
                  {[0, 2, 1, 3, 4, 5].map((ix, k) => (
                    <div key={ix} className={`ms-s2-t${k} relative aspect-square rounded-xl bg-coal-600/70`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- decorative cut-out */}
                      <img src={thumb(ix)} alt="" loading="lazy" className="absolute inset-[10%] h-[80%] w-[80%] object-contain" />
                      <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-cream text-[11px] font-bold text-black">{k + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="px-3 pb-4 pt-5">
                <h3 className="text-xl font-medium">2 · {L.steps[1]!.title}</h3>
                <p className="mt-2 leading-relaxed text-white/55">{L.steps[1]!.text}</p>
              </div>
            </li>

            {/* 3 · check and share */}
            <li data-reveal style={d(200)} className="ms-play flex w-[84%] shrink-0 snap-center flex-col rounded-[2rem] bg-cream p-3 text-ink sm:w-[60%] lg:w-auto">
              <div className="relative flex aspect-[4/3.4] flex-col justify-center overflow-hidden rounded-[1.5rem] bg-paper-50 px-4">
                <ul className="divide-y divide-ink/[0.08]">
                  {[0, 2, 3].map((ix) => {
                    const it = items[ix]!;
                    return (
                      <li key={ix} className="flex items-center gap-3 py-2.5">
                        <span className="relative size-10 shrink-0 rounded-xl bg-paper-200">
                          {/* eslint-disable-next-line @next/next/no-img-element -- decorative cut-out */}
                          <img src={thumb(ix)} alt="" loading="lazy" className="absolute inset-[12%] h-[76%] w-[76%] object-contain" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px]">{it.name.split(" (")[0]}</span>
                        {ix === 3 ? (
                          <span className="inline-flex items-center rounded-full border border-ink/15">
                            <span className="grid size-7 place-items-center"><Minus className="size-3.5" aria-hidden="true" /></span>
                            <span className="ms-s3-qty tabular w-5 text-center text-sm font-medium" />
                            <span className="ms-s3-plus grid size-7 place-items-center rounded-full"><Plus className="size-3.5" aria-hidden="true" /></span>
                          </span>
                        ) : (
                          <span className="tabular text-sm text-ink/50">{it.qty}×</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <span className="ms-s3-toast absolute inset-x-4 bottom-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-sm text-cream">
                  <Check className="size-4 text-sand" strokeWidth={2} aria-hidden="true" />
                  {L.stepDemo.copied}
                </span>
              </div>
              <div className="px-3 pb-4 pt-5">
                <h3 className="text-xl font-medium">3 · {L.steps[2]!.title}</h3>
                <p className="mt-2 leading-relaxed text-ink/70">{L.steps[2]!.text}</p>
              </div>
            </li>
          </ol>
        </section>

        {/* ───────── RESULT: a light section (rhythm, 1 Second Everyday) — total, rooms, van, list with cut-outs ───────── */}
        <section id="result" className="mt-20 bg-cream text-ink sm:mt-28">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28">
            <div data-reveal>
              <Label className="!text-ink/55">{B.eyebrow} · {L.mock.sample}</Label>
              <H2>{B.title}</H2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1fr] lg:gap-5">
              <div className="flex flex-col gap-4 lg:gap-5">
                {/* total + composition by room (Cleaner Kit) */}
                <div data-reveal className="rounded-[2rem] bg-paper-50 p-6 sm:p-8">
                  <p className="ms-label !text-ink/55">{fVol!.title}</p>
                  <p className="tabular mt-2 font-display text-[4.4rem] font-semibold leading-none tracking-[-0.045em] sm:text-[5.6rem]">
                    <CountUp value={totals.volumeM3} locale={locale} digits={1} delay={200} />
                    <span className="ml-2 text-3xl font-medium text-ink/40">m³</span>
                  </p>
                  <p className="tabular mt-3 text-ink/60">
                    {n(totals.weightKg)} kg · {totals.itemCount} {t.result.items} · {totals.boxes} {t.result.boxes}
                  </p>
                  <p className="ms-label mt-8 !text-ink/55">{L.resultRooms}</p>
                  <div className="mt-3 flex h-3 gap-[3px] overflow-hidden rounded-full">
                    {rooms.map((r, i) => (
                      <span key={r.room} className="ms-bar h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(r.vol / roomTotal) * 100}%`, background: ROOM_TONES[i], "--rd": `${300 + i * 120}ms` } as CSSProperties} />
                    ))}
                  </div>
                  <ul className="mt-4 grid gap-x-6 gap-y-2.5 text-[15px] sm:grid-cols-2">
                    {rooms.map((r, i) => (
                      <li key={r.room} className="flex items-center gap-2">
                        <span className="size-2.5 shrink-0 rounded-full ring-1 ring-ink/10" style={{ background: ROOM_TONES[i] }} />
                        <span className="min-w-0 flex-1 truncate">{r.room}</span>
                        <span className="tabular text-ink/55">{n(r.vol)} m³</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* van capacity with a marker (Bevel target band) */}
                <div data-reveal style={d(80)} className="rounded-[2rem] bg-paper-50 p-6 sm:p-8">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-xl font-medium">{t.result.vehicles[totals.vehicle]}</p>
                    <p className="tabular font-display text-3xl font-semibold tracking-[-0.03em]">{load} %</p>
                  </div>
                  <div className="relative mt-4 h-3 rounded-full bg-paper-200">
                    <div className="ms-bar h-full rounded-full bg-ink" style={{ width: `${load}%` }} />
                    <span className="absolute -top-1.5 h-6 w-0.5 rounded-full bg-sand-700" style={{ left: `calc(${load}% - 1px)` }} />
                  </div>
                  <p className="mt-3 text-sm text-ink/55">{fVeh!.title} · {fmt(L.mock.load, { p: load })}</p>
                </div>

                <dl data-reveal style={d(160)} className="grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_1.5fr] lg:gap-5">
                  <div className="rounded-[1.5rem] bg-paper-50 p-5">
                    <dt className="ms-label !text-ink/55">{B.helpersLabel}</dt>
                    <dd className="tabular mt-2 font-display text-4xl font-semibold tracking-[-0.03em]"><CountUp value={totals.helpers} locale={locale} /></dd>
                  </div>
                  <div className="rounded-[1.5rem] bg-paper-50 p-5">
                    <dt className="ms-label !text-ink/55">{B.hoursLabel}</dt>
                    <dd className="tabular mt-2 font-display text-4xl font-semibold tracking-[-0.03em]"><CountUp value={totals.crewHours} locale={locale} digits={1} /></dd>
                  </div>
                  <div className="col-span-2 rounded-[1.5rem] bg-ink p-5 text-cream sm:col-span-1">
                    <dt className="ms-label !text-cream/55">{fPrice!.title}</dt>
                    <dd className="tabular mt-2 whitespace-nowrap font-display text-4xl font-semibold tracking-[-0.03em] text-sand">{n(price.lowEur)}–{n(price.highEur)} €</dd>
                  </div>
                </dl>
              </div>

              {/* inventory: cut-out, name, sub-line, qty, m³ — grouped by room with subtotals (Welmi, Lose It) */}
              <div data-reveal style={d(120)} className="flex flex-col rounded-[2rem] bg-paper-50 p-6 sm:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-xl font-medium">{fInv!.title}</p>
                  <p className="tabular text-sm text-ink/55">{totals.itemCount} {t.result.items}</p>
                </div>
                <p className="tabular mt-5 flex justify-between border-b border-ink/10 pb-2 text-sm text-ink/55">
                  <span>{rooms[0]!.room} · {fmt(L.roomItems, { n: rooms[0]!.count })}</span>
                  <span>{n(rooms[0]!.vol)} m³</span>
                </p>
                <ul className="divide-y divide-ink/[0.07]">
                  {living.map((it, i) => (
                    <li key={it.id} data-reveal style={d(200 + i * 70)} className="flex items-center gap-3 py-2.5">
                      <span className="relative size-11 shrink-0 rounded-xl bg-paper-200">
                        {/* eslint-disable-next-line @next/next/no-img-element -- decorative cut-out */}
                        <img src={thumb(i)} alt="" loading="lazy" className="absolute inset-[12%] h-[76%] w-[76%] object-contain" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px]">{it.name}</span>
                        <span className="block text-[13px] text-ink/50">
                          {it.needsDisassembly ? L.mock.disassembly : it.fragile ? L.mock.fragile : `${n(it.weightKg * it.qty)} kg`}
                        </span>
                      </span>
                      <span className="tabular w-8 text-right text-sm text-ink/50">{it.qty}×</span>
                      <span className="tabular w-16 text-right text-[15px]">{n(it.qty * it.volumeM3)} m³</span>
                    </li>
                  ))}
                </ul>
                <ul className="mt-3 space-y-2">
                  {rooms.slice(1).map((r, i) => (
                    <li key={r.room} className="flex items-center gap-3 rounded-2xl bg-paper-200/60 px-4 py-3 text-[15px]">
                      <span className="size-2.5 shrink-0 rounded-full ring-1 ring-ink/10" style={{ background: ROOM_TONES[i + 1] }} />
                      <span className="min-w-0 flex-1 truncate">{r.room}</span>
                      <span className="tabular text-sm text-ink/50">{fmt(L.roomItems, { n: r.count })}</span>
                      <span className="tabular w-16 text-right">{n(r.vol)} m³</span>
                      <ChevronRight className="size-4 text-ink/35" aria-hidden="true" />
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7">
                  <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-sm font-medium text-cream">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    {B.shareCta}
                  </span>
                  <span className="text-sm text-ink/55">{B.editable}</span>
                </div>
              </div>
            </div>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink/50">{t.result.priceNote}</p>
          </div>
        </section>

        {/* ───────── COMPARE: a sand band breaks the dark rhythm ───────── */}
        <section className="bg-sand text-ink">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-24">
            <div data-reveal>
              <Label className="!text-ink/60">{L.compareEyebrow}</Label>
              <H2>{L.compareTitle}</H2>
            </div>
            <div data-reveal style={d(120)} className="mt-10 border-b border-ink/15">
              <div className="hidden grid-cols-[11rem_1fr_1fr] gap-6 pb-3 text-[15px] sm:grid" aria-hidden="true">
                <span />
                <span className="text-ink/55">{L.compareHead[1]}</span>
                <span className="font-medium">{L.compareHead[2]}</span>
              </div>
              {L.compareRows.map(([k, a, b]) => (
                <div key={k} className="grid gap-1.5 border-t border-ink/15 py-4 sm:grid-cols-[11rem_1fr_1fr] sm:gap-6 sm:py-5">
                  <p className="text-sm text-ink/60 sm:text-[15px]">{k}</p>
                  <p className="order-3 flex gap-2 text-sm text-ink/55 sm:order-none sm:text-[17px]">
                    <Minus className="mt-0.5 size-4 shrink-0 sm:mt-1" aria-hidden="true" />
                    <span><span className="sr-only">{L.compareHead[1]}: </span>{a}</span>
                  </p>
                  <p className="order-2 flex gap-2 text-[17px] font-medium sm:order-none sm:text-lg">
                    <Check className="mt-1 size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    <span><span className="sr-only">{L.compareHead[2]}: </span>{b}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── PRIVACY ───────── */}
        <section id="privacy">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
            <div data-reveal>
              <Label>{L.privacyEyebrow}</Label>
              <H2 className="lg:text-5xl">{L.privacyTitle}</H2>
              <Link href={`/${locale}/datenschutz`} className="group mt-8 inline-flex min-h-11 items-center gap-2 text-white/70 hover:text-white">
                {L.privacyLink}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {L.privacyPoints.map((p, i) => {
                const Icon = PRIVACY_ICONS[i] ?? Smartphone;
                return (
                  <li key={p.title} data-reveal style={d(i * 80)} className="rounded-[1.75rem] bg-coal-800 p-6">
                    <span className="grid size-11 place-items-center rounded-2xl bg-coal-600">
                      <Icon className="size-5 text-sand" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg">{p.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-white/55">{p.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ───────── PARTNERS ───────── */}
        <section className="mx-auto max-w-6xl px-5 sm:px-6">
          <div data-reveal className="grid items-end gap-10 rounded-[2rem] bg-coal-800 p-7 sm:p-12 lg:grid-cols-[1.3fr_1fr]">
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

        {/* ───────── FINAL CTA: the painted room once more ───────── */}
        <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6 sm:pb-24">
          <div data-reveal className="relative overflow-hidden rounded-[2rem]">
            <div className="absolute inset-0">
              <SceneOverlay scene={ROOM_WIDE} src="/scan/room-wide.webp" marks={marksWide.map(({ name, n: k }) => ({ name, n: k }))} mode="static" className="h-full w-full" badge={6} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/45" />
            <div className="relative px-5 py-20 text-center sm:py-28">
              <h2 className="mx-auto max-w-3xl font-display font-semibold text-[2.6rem] leading-[1] tracking-[-0.035em] text-balance sm:text-6xl">{L.finalTitle}</h2>
              <p className="mt-5 text-white/70">{L.finalText}</p>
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
