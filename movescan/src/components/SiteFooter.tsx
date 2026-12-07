import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { CALCULATORS, CALC_ORDER, calcPath } from "@/content/calculators";
import { Logo } from "./Logo";

export function SiteFooter({ locale, t }: { locale: Locale; t: Dict; dark?: boolean }) {
  const col = "text-sm font-light text-white/50 transition-colors hover:text-white";
  return (
    <footer className="border-t border-white/[0.07] bg-night text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Logo label={t.brand} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/45">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.product}>
          <p className="ms-label">{t.footer.product}</p>
          <ul className="mt-4 space-y-2.5">
            <li><Link className={col} href={`/${locale}/scan`}>{t.footer.scan}</Link></li>
            <li><Link className={col} href={`/${locale}/waitlist`}>{t.footer.waitlist}</Link></li>
            <li><Link className={col} href={`/${locale}/providers`}>{t.footer.partners}</Link></li>
            <li><Link className={col} href={`/${locale}/fuer-umzugsfirmen`}>{t.footerMk.forFirms}</Link></li>
          </ul>
        </nav>
        {/* the calculators are German pages */}
        {locale === "de" && (
          <nav aria-label={t.footerMk.calculators}>
            <p className="ms-label">{t.footerMk.calculators}</p>
            <ul className="mt-4 space-y-2.5">
              {CALC_ORDER.map((s) => (
                <li key={s}><Link className={col} href={calcPath(s)}>{CALCULATORS[s].h1}</Link></li>
              ))}
            </ul>
          </nav>
        )}
        <nav aria-label={t.footer.legal}>
          <p className="ms-label">{t.footer.legal}</p>
          <ul className="mt-4 space-y-2.5">
            <li><Link className={col} href={`/${locale}/impressum`}>{t.footer.imprint}</Link></li>
            <li><Link className={col} href={`/${locale}/datenschutz`}>{t.footer.privacy}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-5 py-6 text-xs text-white/35 sm:px-6">
          <span>© {new Date().getFullYear()} {t.brand}</span>
          <span>{t.footer.madeIn}</span>
        </div>
      </div>
    </footer>
  );
}
