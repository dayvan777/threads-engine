import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { LocaleSwitch } from "./LocaleSwitch";
import { Logo } from "./Logo";

export function PageHeader({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <header className="bg-ink-900 text-white">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-4 sm:px-6">
        <Link href={`/${locale}`} aria-label={t.brand}><Logo label={t.brand} /></Link>
        <LocaleSwitch locale={locale} label={t.nav.switchTo} title={t.nav.switchLabel} />
      </div>
    </header>
  );
}
