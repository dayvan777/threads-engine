import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { LocaleSwitch } from "./LocaleSwitch";
import { Logo } from "./Logo";

/** Quiet top bar: logo, section links, language and one cream call to action. */
export function SiteNav({ locale, t }: { locale: Locale; t: Dict; dark?: boolean }) {
  const home = `/${locale}`;
  const links = [
    { href: `${home}#how`, label: t.nav.how },
    { href: `${home}#result`, label: t.nav.features },
    { href: `${home}#privacy`, label: t.nav.privacy },
    { href: `${home}#faq`, label: t.nav.faq },
    { href: `${home}/providers`, label: t.nav.partners },
  ];
  return (
    <header className="sticky top-0 z-40 bg-night/60 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-6">
        <Link href={home} aria-label={t.brand} className="shrink-0">
          <Logo label={t.brand} />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-7 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-white/55 transition-colors duration-200 hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
          <Link
            href={`/${locale}/scan`}
            className="group inline-flex min-h-10 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-medium text-black transition-colors hover:bg-white"
          >
            {t.nav.cta}
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
