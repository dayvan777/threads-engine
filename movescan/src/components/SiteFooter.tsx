import Link from "next/link";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";

export function SiteFooter({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <footer className="border-t border-ink-200 bg-paper">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-ink-500 sm:px-6">
        <span>© {new Date().getFullYear()} {t.brand}</span>
        <Link className="hover:text-text" href={`/${locale}/impressum`}>{t.footer.imprint}</Link>
        <Link className="hover:text-text" href={`/${locale}/datenschutz`}>{t.footer.privacy}</Link>
        <span className="sm:ml-auto">{t.footer.madeIn}</span>
      </div>
    </footer>
  );
}
