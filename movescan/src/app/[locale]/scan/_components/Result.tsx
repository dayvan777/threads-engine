"use client";
import { ArrowRight, Pencil, Share2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent, priceGuideDE } from "@/domain/totals";
import { funFacts, type Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { Ring } from "@/components/landing/HeroVisual";
import { CountUp } from "@/components/motion/CountUp";
import { Shell } from "./Shell";

export const COUNTRIES = ["DE", "AT", "CH", "NL", "BE", "PL", "FR", "GB", "US"] as const;

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="ms-tile p-4 sm:p-5">
      <p className="ms-label">{label}</p>
      <p className="tabular mt-2 text-lg font-light leading-snug">{value}</p>
      {children}
    </div>
  );
}

export function groupByRoom(items: Item[]) {
  const map = new Map<string, Item[]>();
  for (const it of items) map.set(it.room, [...(map.get(it.room) ?? []), it]);
  return [...map.entries()];
}

export function InventoryList({ items, locale }: { items: Item[]; locale: Locale }) {
  return (
    <div className="space-y-6">
      {groupByRoom(items).map(([room, list]) => (
        <section key={room}>
          <h3 className="ms-label">{room}</h3>
          <ul className="mt-2.5 divide-y divide-white/[0.07] rounded-[1.25rem] bg-night-800">
            {list.map((it) => (
              <li key={it.id} className="flex items-baseline justify-between gap-3 px-4 py-3">
                <span className="min-w-0 font-light">
                  <span className="tabular mr-2 text-white/35">{it.qty}×</span>
                  {it.name}
                </span>
                <span className="tabular shrink-0 text-sm text-white/45">
                  {formatNumber(it.qty * it.volumeM3, locale)} m³
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Result({
  t, locale, items, totals, scanId, shareSlug, defaultCountry, onEdit, onNewScan,
}: {
  t: Dict;
  locale: Locale;
  items: Item[];
  totals: Totals;
  scanId: string;
  shareSlug: string;
  defaultCountry: string;
  onEdit: () => void;
  onNewScan: () => void;
}) {
  const [country, setCountry] = useState(defaultCountry);
  const [copied, setCopied] = useState(false);
  const price = country === "DE" ? priceGuideDE(totals) : null;
  const facts = useMemo(() => funFacts(items, totals, locale), [items, totals, locale]);
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const vol = formatNumber(totals.volumeM3, locale);

  async function share() {
    const url = `${window.location.origin}/s/${shareSlug}`;
    const text = fmt(t.result.shareText, { volume: vol, items: totals.itemCount });
    track("share_clicked", { country });
    void fetch(`/api/scans/${scanId}/share`, { method: "POST" }).catch(() => {});
    if (navigator.share) {
      try {
        await navigator.share({ title: t.brand, text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t.result.share, url);
    }
  }

  const ctaHref =
    country === "DE"
      ? `/${locale}/waitlist?scan=${scanId}`
      : `/${locale}/waitlist?scan=${scanId}&country=${country}`;

  const load = loadPercent(totals);

  return (
    <div className="min-h-dvh bg-night text-text">
      <header className="relative overflow-hidden px-5 pb-4 pt-3">
        <div className="ms-breathe pointer-events-none absolute left-1/2 top-24 size-80 -translate-x-1/2 rounded-full bg-sand/10 blur-[90px]" aria-hidden="true" />
        <div className="relative mx-auto max-w-lg">
          <div className="flex h-12 items-center">
            <Logo label={t.brand} />
          </div>
          <div className="ms-enter mt-6 flex flex-col items-center text-center">
            <h1 className="ms-label">{t.result.title}</h1>
            <div className="relative mt-5 [view-transition-name:ms-stage]">
              <Ring value={load} size={232} stroke={3} delay={250} />
              <div className="absolute inset-0 grid place-items-center">
                <div>
                  <p className="tabular text-[4.25rem] font-extralight leading-none tracking-[-0.05em]" data-testid="volume">
                    <CountUp value={totals.volumeM3} locale={locale} digits={1} duration={1400} />{" "}<span className="text-2xl font-light text-white/45">m³</span>
                  </p>
                  <p className="tabular mt-3 text-sm text-white/45">
                    {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-5 text-sm text-white/50">
              {t.result.vehicles[totals.vehicle]} · {fmt(t.landing.mock.load, { p: load })}
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-sand/25 px-3 py-1 text-xs text-sand">
              <Sparkles className="size-3" aria-hidden="true" />
              {t.result.aiLabel}
            </p>
          </div>
        </div>
      </header>

      <Shell
        bar={false}
        footer={
          <div className="flex gap-2">
            <Button variant="outline" className="shrink-0 px-4" onClick={share} aria-label={t.result.share}>
              <Share2 className="size-5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{copied ? t.result.copied : t.result.share}</span>
            </Button>
            <Link href={ctaHref} className={buttonClass("primary", "flex-1 px-4 text-[15px] leading-tight")}>
              {country === "DE" ? t.result.ctaDe : t.result.ctaOther}
              <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        }
      >
        <div className="ms-enter mt-2 grid grid-cols-2 gap-2.5" style={{ animationDelay: "120ms" }}>
          <Stat label={t.result.vehicle}
            value={`${totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}${t.result.vehicles[totals.vehicle]}`}>
            <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
              <div className="ms-bar h-full rounded-full bg-sand" style={{ width: `${load}%` }} />
            </div>
          </Stat>
          <Stat label={t.result.crew}
            value={`${fmt(t.result.helpers, { n: totals.helpers })} · ${fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}`} />
          <Stat label={t.result.weight} value={`${formatNumber(totals.weightKg, locale, 0)} kg`} />
          <Stat label={t.result.boxes} value={String(totals.boxes)} />
        </div>

        <div className="ms-tile ms-enter mt-2.5 p-5" style={{ animationDelay: "200ms" }}>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="country" className="ms-label">{t.result.country}</label>
            <select
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="min-h-11 rounded-full border border-white/10 bg-night-700 px-4 text-sm"
            >
              {COUNTRIES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
              {!COUNTRIES.includes(country as (typeof COUNTRIES)[number]) && <option value={country}>{names.of(country) ?? country}</option>}
            </select>
          </div>
          {price && (
            <div className="mt-5 border-t border-white/[0.07] pt-5" data-testid="price">
              <p className="ms-label">{t.result.priceTitle}</p>
              <p className="tabular mt-2 text-5xl font-extralight tracking-[-0.04em]">
                {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} <span className="text-2xl text-white/45">€</span>
              </p>
              <p className="mt-2 text-sm font-light leading-relaxed text-white/45">{t.result.priceNote}</p>
            </div>
          )}
        </div>

        {facts.length > 0 && (
          <section className="mt-8">
            <h2 className="font-serif text-3xl">{t.result.funTitle}</h2>
            <ul className="mt-4 space-y-2">
              {facts.map((f) => (
                <li key={f} className="flex gap-3 rounded-[1.25rem] bg-night-800 px-4 py-3.5 font-light leading-snug text-white/80">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sand" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-3xl">{t.result.listTitle}</h2>
            <Button variant="ghost" onClick={onEdit}>
              <Pencil className="size-4" aria-hidden="true" />
              {t.result.edit}
            </Button>
          </div>
          <div className="mt-3">
            <InventoryList items={items} locale={locale} />
          </div>
        </section>

        <Button variant="ghost" className="mx-auto mt-10 text-white/45" onClick={onNewScan}>
          {t.scan.newScan}
        </Button>
      </Shell>
    </div>
  );
}
