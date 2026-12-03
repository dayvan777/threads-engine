import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import { SiteNav } from "./SiteNav";

/** Header for secondary pages — the same bar as the landing page. */
export function PageHeader({ locale, t }: { locale: Locale; t: Dict }) {
  return <SiteNav locale={locale} t={t} />;
}
