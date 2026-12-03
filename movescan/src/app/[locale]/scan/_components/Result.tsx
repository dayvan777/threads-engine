"use client";
import { ArrowRight, Boxes, Pencil, Share2, Sparkles, Truck, Users, Weight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent, priceGuideDE } from "@/domain/totals";
import { funFacts, type Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { Shell } from "./Shell";

export const COUNTRIES = ["DE", "AT", "CH", "NL", "BE", "PL", "FR", "GB", "US"] as const;

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(10,18,32,0.15)]">
      <div className="flex items-center gap-2 text-sm text-ink-500">
        {icon}
        {label}
      </div>
      <p className="tabular mt-2 text-base font-semibold leading-snug">{value}</p>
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
          <h3 className="text-sm font-semibold text-ink-500">{room}</h3>
          <ul className="mt-2 divide-y divide-ink-200 rounded-2xl border border-ink-200 bg-white">
            {list.map((it) => (
              <li key={it.id} className="flex items-baseline justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="tabular mr-2 text-ink-500">{it.qty}×</span>
                  {it.name}
                </span>
                <span className="tabular shrink-0 text-sm text-ink-500">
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

  return (
    <div className="min-h-dvh bg-paper">
      <header className="relative overflow-hidden bg-ink-950 px-4 pb-20 pt-3 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-lime/15 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-lg">
          <div className="flex h-12 items-center justify-between">
            <Logo label={t.brand} />
            <p className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-xs font-medium text-lime">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t.result.aiLabel}
            </p>
          </div>
          <h1 className="mt-8 text-sm font-medium text-ink-400">{t.result.title}</h1>
          <p className="tabular mt-1 text-7xl font-semibold tracking-[-0.04em]" data-testid="volume">
            {vol}{" "}<span className="text-3xl font-medium text-ink-400">m³</span>
          </p>
          <p className="tabular mt-2 text-ink-300">
            {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg
          </p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div className="h-full rounded-full bg-lime" style={{ width: `${loadPercent(totals)}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-400">
            {t.result.vehicles[totals.vehicle]} · {fmt(t.landing.mock.load, { p: loadPercent(totals) })}
          </p>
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
        <div className="relative z-10 -mt-16 grid grid-cols-2 gap-3">
          <Stat icon={<Truck className="size-4" aria-hidden="true" />} label={t.result.vehicle}
            value={`${totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}${t.result.vehicles[totals.vehicle]}`} />
          <Stat icon={<Users className="size-4" aria-hidden="true" />} label={t.result.crew}
            value={`${fmt(t.result.helpers, { n: totals.helpers })} · ${fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}`} />
          <Stat icon={<Weight className="size-4" aria-hidden="true" />} label={t.result.weight}
            value={`${formatNumber(totals.weightKg, locale, 0)} kg`} />
          <Stat icon={<Boxes className="size-4" aria-hidden="true" />} label={t.result.boxes}
            value={String(totals.boxes)} />
        </div>

        <div className="mt-3 rounded-2xl border border-ink-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="country" className="text-sm text-ink-500">{t.result.country}</label>
            <select
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="min-h-11 rounded-xl border border-ink-200 bg-white px-3 text-sm"
            >
              {COUNTRIES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
              {!COUNTRIES.includes(country as (typeof COUNTRIES)[number]) && <option value={country}>{names.of(country) ?? country}</option>}
            </select>
          </div>
          {price && (
            <div className="mt-4 border-t border-ink-200 pt-4" data-testid="price">
              <p className="text-sm text-ink-500">{t.result.priceTitle}</p>
              <p className="tabular mt-1 text-4xl font-semibold tracking-tight">
                {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} €
              </p>
              <p className="mt-1 text-sm text-ink-500">{t.result.priceNote}</p>
            </div>
          )}
        </div>

        {facts.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-semibold">{t.result.funTitle}</h2>
            <ul className="mt-3 space-y-2">
              {facts.map((f) => (
                <li key={f} className="rounded-2xl border border-ink-200 bg-white px-4 py-3 leading-snug">{f}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t.result.listTitle}</h2>
            <Button variant="ghost" onClick={onEdit}>
              <Pencil className="size-4" aria-hidden="true" />
              {t.result.edit}
            </Button>
          </div>
          <div className="mt-3">
            <InventoryList items={items} locale={locale} />
          </div>
        </section>

        <Button variant="ghost" className="mx-auto mt-8 text-ink-500" onClick={onNewScan}>
          {t.scan.newScan}
        </Button>
      </Shell>
    </div>
  );
}
