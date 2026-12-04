import type { Metadata } from "next";
import { ArrowRight, Boxes, Sparkles, Truck, Users, Weight } from "lucide-react";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { funFacts } from "@/domain/funFacts";
import { fmt, formatNumber, getDictionary } from "@/lib/i18n";
import { loadPublicScan } from "@/server/publicScan";
import { InventoryList } from "@/app/[locale]/scan/_components/Result";

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const scan = await loadPublicScan(slug);
  if (!scan) return { robots: { index: false } };
  const t = getDictionary(scan.locale);
  const title = fmt(t.share.title, { volume: formatNumber(scan.totals.volumeM3, scan.locale) });
  return {
    title,
    description: `${scan.totals.itemCount} ${t.result.items} · ${t.share.by}`,
    robots: { index: false, follow: false },
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    openGraph: { title, type: "website" },
    twitter: { card: "summary_large_image", title },
  };
}

export default async function SharePage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const scan = await loadPublicScan(slug);
  if (!scan) notFound();
  const { locale, totals, items } = scan;
  const t = getDictionary(locale);
  const facts = funFacts(items, totals, locale);
  const stats = [
    { icon: Truck, label: t.result.vehicle, value: `${totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}${t.result.vehicles[totals.vehicle]}` },
    { icon: Users, label: t.result.crew, value: `${fmt(t.result.helpers, { n: totals.helpers })} · ${fmt(t.result.hours, { n: formatNumber(totals.crewHours, locale) })}` },
    { icon: Weight, label: t.result.weight, value: `${formatNumber(totals.weightKg, locale, 0)} kg` },
    { icon: Boxes, label: t.result.boxes, value: String(totals.boxes) },
  ];

  return (
    <div className="min-h-dvh bg-night">
      <header className="bg-night-900 px-4 pb-16 pt-4 text-white">
        <div className="mx-auto max-w-lg">
          <Logo label={t.brand} />
          <p className="mt-8 flex items-center gap-1.5 font-mono text-xs text-sand">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t.result.aiLabel}
          </p>
          <p className="tabular mt-2 text-7xl font-extralight tracking-[-0.05em]" data-testid="volume">
            {formatNumber(totals.volumeM3, locale)} m³
          </p>
          <p className="tabular mt-2 text-white/50" data-testid="item-count">
            {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 pb-32">
        <div className="-mt-10 grid grid-cols-2 gap-3">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-night-800 p-4">
              <div className="flex items-center gap-2 text-sm text-white/55">
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </div>
              <p className="tabular mt-2 font-semibold leading-snug">{value}</p>
            </div>
          ))}
        </div>
        {facts.length > 0 && (
          <ul className="mt-6 space-y-2">
            {facts.map((f) => <li key={f} className="rounded-2xl bg-night-800 px-4 py-3 font-light text-white/80">{f}</li>)}
          </ul>
        )}
        <h2 className="mt-8 text-lg font-semibold">{t.result.listTitle}</h2>
        <div className="mt-3"><InventoryList items={items} locale={locale} /></div>
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-night-800">
        <div className="mx-auto max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <ButtonLink href={`/${locale}`} className="w-full">
            {t.share.cta}
            <ArrowRight className="size-5" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
