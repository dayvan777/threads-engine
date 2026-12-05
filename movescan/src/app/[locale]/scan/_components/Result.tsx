"use client";
import {
  Archive, Armchair, ArrowRight, BedDouble, Bike, Box, Flower2, Package, Pencil, Refrigerator, Share2, Sofa, Sparkles, Tv, RectangleHorizontal,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import type { Item, Totals } from "@/domain/inventory";
import { loadPercent, priceGuideDE } from "@/domain/totals";
import { funFacts, type Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { CountUp } from "@/components/motion/CountUp";
import { Shell } from "./Shell";

export const COUNTRIES = ["DE", "AT", "CH", "NL", "BE", "PL", "FR", "GB", "US"] as const;

export function groupByRoom(items: Item[]) {
  const map = new Map<string, Item[]>();
  for (const it of items) map.set(it.room, [...(map.get(it.room) ?? []), it]);
  return [...map.entries()];
}

const CATEGORY_ICON: Record<Item["category"], LucideIcon> = {
  furniture: Armchair, appliance: Refrigerator, box: Package, bed: BedDouble, table: RectangleHorizontal, seating: Sofa,
  storage: Archive, electronics: Tv, decor: Flower2, sports: Bike, other: Box,
};
/** Room tones on dark: one warm family, cycled when a flat has more rooms. */
export const ROOM_TONES_DARK = ["#e8bd8c", "#a8743c", "#f3e2cc", "#6b5f53", "#d9a56e", "#c7c7c7"];

/** Rooms with their item count and volume, biggest first in the order they were found. */
export function roomTotals(items: Item[]) {
  return groupByRoom(items).map(([room, list]) => ({
    room,
    count: list.reduce((s, it) => s + it.qty, 0),
    vol: list.reduce((s, it) => s + it.qty * it.volumeM3, 0),
  }));
}

/** Volume split by room: a segmented bar with a dot legend (Cleaner Kit pattern). */
export function RoomBar({ items, locale }: { items: Item[]; locale: Locale }) {
  const rooms = roomTotals(items);
  const total = rooms.reduce((s, r) => s + r.vol, 0) || 1;
  if (rooms.length < 2) return null;
  return (
    <div>
      <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-full" aria-hidden="true">
        {rooms.map((r, i) => (
          <span key={r.room} className="ms-bar h-full" style={{ width: `${(r.vol / total) * 100}%`, background: ROOM_TONES_DARK[i % ROOM_TONES_DARK.length] }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 text-sm">
        {rooms.map((r, i) => (
          <li key={r.room} className="flex min-w-0 items-center gap-2">
            <span className="size-2 shrink-0 rounded-full" style={{ background: ROOM_TONES_DARK[i % ROOM_TONES_DARK.length] }} />
            <span className="min-w-0 flex-1 truncate text-white/75">{r.room}</span>
            <span className="tabular text-white/45">{formatNumber(r.vol, locale)} m³</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Items grouped by room, subtotal in each header; each row: icon tile, name, sub-line, qty, m³ (Welmi, Lose It). */
export function InventoryList({ items, locale }: { items: Item[]; locale: Locale }) {
  return (
    <div className="space-y-6">
      {roomTotals(items).map(({ room, count, vol }) => (
        <section key={room}>
          <h3 className="tabular flex items-baseline justify-between gap-3 px-1 text-sm text-white/55">
            <span className="text-[15px] text-white">{room}</span>
            <span>{count} · {formatNumber(vol, locale)} m³</span>
          </h3>
          <ul className="mt-2.5 divide-y divide-white/[0.06] rounded-[1.25rem] bg-coal-800">
            {items.filter((it) => it.room === room).map((it) => {
              const Icon = CATEGORY_ICON[it.category] ?? Box;
              return (
                <li key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coal-700">
                    <Icon className="size-[18px] text-sand" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{it.name}</span>
                    <span className="tabular block text-[13px] text-white/40">{formatNumber(it.qty * it.weightKg, locale, 0)} kg</span>
                  </span>
                  <span className="tabular w-8 text-right text-sm text-white/40">{it.qty}×</span>
                  <span className="tabular w-14 text-right text-sm text-white/70">{formatNumber(it.qty * it.volumeM3, locale)} m³</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Result({
  t, locale, items, totals, scanId, shareSlug, defaultCountry, photos = [], onEdit, onNewScan,
}: {
  t: Dict;
  locale: Locale;
  items: Item[];
  totals: Totals;
  scanId: string;
  shareSlug: string;
  defaultCountry: string;
  /** Frames from this scan (object URLs). Empty after a reload — then the header has no photo. */
  photos?: string[];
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

  // A frame from the middle of the video: the start is often still moving or pointing at the floor.
  const photo = photos[Math.floor(photos.length / 2)];

  return (
    <div className="min-h-dvh bg-night text-text">
      {/* Your room on top, the result as a sheet below (same composition as the landing page). */}
      <header className="relative">
        <div className="relative mx-auto max-w-lg">
          <div className={`relative overflow-hidden [view-transition-name:ms-stage] ${photo ? "aspect-[4/3] sm:mt-4 sm:rounded-[2rem]" : "h-16"}`}>
            {photo && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL of the user's own frame */}
                <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/30" />
                <span className="absolute bottom-9 left-5 rounded-full bg-black/60 px-3 py-1 text-xs text-white/85 backdrop-blur-md">
                  {fmt(t.result.frames, { n: photos.length })}
                </span>
              </>
            )}
            <div className="absolute inset-x-5 top-3 flex h-12 items-center">
              <Logo label={t.brand} />
            </div>
          </div>

          <div className={`ms-enter relative rounded-t-[2rem] bg-night px-5 pt-7 ${photo ? "-mt-6" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <h1 className="ms-label">{t.result.title}</h1>
              <p className="inline-flex items-center gap-1.5 rounded-full border border-sand/25 px-3 py-1 text-xs text-sand">
                <Sparkles className="size-3" aria-hidden="true" />
                {t.result.aiLabel}
              </p>
            </div>
            <p className="tabular mt-3 font-display text-[4.5rem] font-semibold leading-none tracking-[-0.04em]" data-testid="volume">
              <CountUp value={totals.volumeM3} locale={locale} digits={1} duration={1400} />{" "}<span className="text-3xl font-medium text-white/45">m³</span>
            </p>
            <p className="tabular mt-3 text-white/55">
              {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg · {totals.boxes} {t.result.boxes}
            </p>

            <div className="mt-7">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-xl">
                  {totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}{t.result.vehicles[totals.vehicle]}
                </p>
                <p className="tabular text-white/55">{load} %</p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
                <div className="ms-bar h-full rounded-full bg-sand" style={{ width: `${load}%` }} />
              </div>
              <p className="mt-2 text-sm text-white/40">{t.result.vehicle} · {fmt(t.landing.mock.load, { p: load })}</p>
            </div>
            <div className="mt-7">
              <RoomBar items={items} locale={locale} />
            </div>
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
        <dl className="ms-enter grid grid-cols-2 gap-3" style={{ animationDelay: "120ms" }}>
          <div className="rounded-[1.25rem] bg-coal-800 p-4">
            <dt className="ms-label">{t.landing.bento.helpersLabel}</dt>
            <dd className="tabular mt-1.5 font-display text-3xl font-semibold tracking-[-0.03em]">{totals.helpers}</dd>
          </div>
          <div className="rounded-[1.25rem] bg-coal-800 p-4">
            <dt className="ms-label">{t.landing.bento.hoursLabel}</dt>
            <dd className="tabular mt-1.5 font-display text-3xl font-semibold tracking-[-0.03em]">{formatNumber(totals.crewHours, locale)} h</dd>
          </div>
        </dl>

        <div className="ms-tile ms-enter mt-3 p-5" style={{ animationDelay: "200ms" }}>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="country" className="ms-label">{t.result.country}</label>
            <select
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="min-h-11 rounded-full border border-white/10 bg-coal-700 px-4 text-sm"
            >
              {COUNTRIES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
              {!COUNTRIES.includes(country as (typeof COUNTRIES)[number]) && <option value={country}>{names.of(country) ?? country}</option>}
            </select>
          </div>
          {price && (
            <div className="mt-5 border-t border-white/[0.07] pt-5" data-testid="price">
              <p className="ms-label">{t.result.priceTitle}</p>
              <p className="tabular mt-2 font-display text-5xl font-semibold tracking-[-0.03em] text-sand">
                {formatNumber(price.lowEur, locale, 0)}–{formatNumber(price.highEur, locale, 0)} <span className="text-2xl text-white/45">€</span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-white/45">{t.result.priceNote}</p>
            </div>
          )}
        </div>

        {facts.length > 0 && (
          <section className="mt-8">
            <h2 className="font-display font-semibold text-3xl">{t.result.funTitle}</h2>
            <ul className="mt-4 space-y-2">
              {facts.map((f) => (
                <li key={f} className="flex gap-3 rounded-[1.25rem] bg-coal-800 px-4 py-3.5 leading-snug text-white/80">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sand" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-3xl">{t.result.listTitle}</h2>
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
