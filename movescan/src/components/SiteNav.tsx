import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { ButtonLink } from "./Button";
import { LocaleSwitch } from "./LocaleSwitch";
import { Logo } from "./Logo";

/** Sticky top bar for marketing pages. Section links point at the landing page anchors. */
export function SiteNav({ locale, t }: { locale: Locale; t: Dict }) {
  const home = `/${locale}`;
  const links = [
    { href: `${home}#how`, label: t.nav.how },
    { href: `${home}#result`, label: t.nav.features },
    { href: `${home}#privacy`, label: t.nav.privacy },
    { href: `${home}#faq`, label: t.nav.faq },
    { href: `${home}/providers`, label: t.nav.partners },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/80 bg-white/85 backdrop-blur-md supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href={home} aria-label={t.brand} className="shrink-0">
          <Logo label={t.brand} />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm text-ink-600 transition-colors hover:bg-ink-100 hover:text-text">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
          <ButtonLink href={`/${locale}/scan`} variant="dark" className="min-h-10 px-4 text-sm">
            {t.nav.cta}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
