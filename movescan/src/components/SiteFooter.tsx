import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { Logo } from "./Logo";

export function SiteFooter({ locale, t }: { locale: Locale; t: Dict }) {
  const col = "text-sm text-ink-500 transition-colors hover:text-text";
  return (
    <footer className="border-t border-ink-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo label={t.brand} />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-500">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.product}>
          <p className="text-sm font-semibold">{t.footer.product}</p>
          <ul className="mt-3 space-y-2">
            <li><Link className={col} href={`/${locale}/scan`}>{t.footer.scan}</Link></li>
            <li><Link className={col} href={`/${locale}/waitlist`}>{t.footer.waitlist}</Link></li>
            <li><Link className={col} href={`/${locale}/providers`}>{t.footer.partners}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t.footer.legal}>
          <p className="text-sm font-semibold">{t.footer.legal}</p>
          <ul className="mt-3 space-y-2">
            <li><Link className={col} href={`/${locale}/impressum`}>{t.footer.imprint}</Link></li>
            <li><Link className={col} href={`/${locale}/datenschutz`}>{t.footer.privacy}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink-200">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-ink-500 sm:px-6">
          <span>© {new Date().getFullYear()} {t.brand}</span>
          <span>{t.footer.madeIn}</span>
        </div>
      </div>
    </footer>
  );
}
