"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dict } from "@/lib/i18n";

type Props = { locale: string; t: Dict["firma"]; brand: string; newCount: number; firm: { legalName: string; name: string; city: string } };

const initials = (name: string) =>
  name.split(/[\s&-]+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function TopBar({ locale, t, brand, newCount, firm }: Props) {
  const path = usePathname();
  const base = `/${locale}/firma`;
  const tabs = [
    { href: base, label: t.tabs.requests, count: newCount, on: path === base || path.startsWith(`${base}/anfragen`) },
    { href: `${base}/auftraege`, label: t.tabs.orders, on: path.startsWith(`${base}/auftraege`) },
    { href: `${base}/tarife`, label: t.tabs.tariffs, on: path.startsWith(`${base}/tarife`) },
  ];
  return (
    <header className="border-b-[0.5px] border-mk-sep bg-mk-bg">
      <div className="flex min-h-16 flex-wrap items-center gap-x-7 gap-y-1 px-4 py-2 sm:px-6 min-[900px]:flex-nowrap min-[900px]:py-0">
        <Link href={base} className="flex items-center gap-2 font-display text-[21px] font-bold tracking-[-0.02em]">
          {/* rendered object (generated asset), not a drawn logo */}
          <img src="/mk/boxes.webp" alt="" width={34} height={34} className="size-[34px] object-contain" />
          {brand}
          <span className="ml-0.5 font-sans text-[15px] font-medium tracking-normal text-mk-ink2">{t.forFirms}</span>
        </Link>
        <div className="ml-auto flex items-center gap-2.5 font-semibold min-[900px]:order-last">
          <div className="hidden text-right leading-tight sm:block">
            {firm.legalName}
            <span className="block text-[13px] font-normal leading-[15px] text-mk-ink2">{firm.city}</span>
          </div>
          <span
            aria-hidden
            className="flex size-[34px] items-center justify-center rounded-full bg-mk-ink text-[13px] text-white"
            title={firm.name}
          >
            {initials(firm.name)}
          </span>
        </div>
        <nav aria-label={t.area} className="-mx-1 flex w-full gap-1 overflow-x-auto px-1 pb-1 min-[900px]:w-auto min-[900px]:pb-0">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.on ? "page" : undefined}
              className={clsx(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-medium transition-colors",
                tab.on ? "bg-mk-fill font-semibold text-mk-ink" : "text-mk-ink2 hover:text-mk-ink",
              )}
            >
              {tab.label}
              {!!tab.count && <b className="font-semibold text-mk-kraft">{tab.count}</b>}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
