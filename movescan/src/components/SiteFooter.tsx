import clsx from "clsx";
import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { Logo } from "./Logo";

export function SiteFooter({ locale, t, dark }: { locale: Locale; t: Dict; dark?: boolean }) {
  const col = clsx("text-sm transition-colors", dark ? "text-white/50 hover:text-white" : "text-ink-500 hover:text-text");
  return (
    <footer className={clsx("border-t", dark ? "border-white/10 bg-night text-white" : "border-ink-200 bg-white")}>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo label={t.brand} />
          <p className={clsx("mt-3 max-w-xs text-sm leading-relaxed", dark ? "text-white/50" : "text-ink-500")}>{t.footer.tagline}</p>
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
      <div className={clsx("border-t", dark ? "border-white/10" : "border-ink-200")}>
        <div className={clsx("mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-5 text-xs sm:px-6", dark ? "text-white/40" : "text-ink-500")}>
          <span>© {new Date().getFullYear()} {t.brand}</span>
          <span>{t.footer.madeIn}</span>
        </div>
      </div>
    </footer>
  );
}
