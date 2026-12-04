import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { LocaleSwitch } from "./LocaleSwitch";
import { Logo } from "./Logo";

/** Floating glass pill nav. `dark` on the landing page, light on form pages. */
export function SiteNav({ locale, t, dark }: { locale: Locale; t: Dict; dark?: boolean }) {
  const home = `/${locale}`;
  const links = [
    { href: `${home}#how`, label: t.nav.how },
    { href: `${home}#result`, label: t.nav.features },
    { href: `${home}#privacy`, label: t.nav.privacy },
    { href: `${home}#faq`, label: t.nav.faq },
    { href: `${home}/providers`, label: t.nav.partners },
  ];
  return (
    <header className={clsx("sticky top-0 z-40 px-3 pt-3", dark ? "text-white" : "text-text")}>
      <div
        className={clsx(
          "mx-auto flex h-14 max-w-6xl items-center gap-4 rounded-full pl-4 pr-2 backdrop-blur-xl",
          dark
            ? "border border-white/10 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            : "border border-ink-200 bg-white/80 shadow-[0_8px_30px_-12px_rgba(10,18,32,0.18)]",
        )}
      >
        <Link href={home} aria-label={t.brand} className="shrink-0">
          <Logo label={t.brand} />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={clsx(
                "rounded-full px-3 py-2 text-sm transition-colors",
                dark ? "text-white/65 hover:bg-white/10 hover:text-white" : "text-ink-600 hover:bg-ink-100 hover:text-text",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
          <Link
            href={`/${locale}/scan`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-lime px-4 text-sm font-semibold text-ink-950 transition-colors hover:bg-lime-600"
          >
            {t.nav.cta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
