import type { Metadata } from "next";
import { getDictionary, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: LayoutProps<"/[locale]/firma">): Promise<Metadata> {
  const { locale } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "de");
  return { title: `${t.brand} ${t.firma.forFirms}`, robots: { index: false } };
}

/** The firm area uses the light marketplace look (see .mk in globals.css). */
export default function FirmaLayout({ children }: LayoutProps<"/[locale]/firma">) {
  return <div className="mk flex flex-1 flex-col">{children}</div>;
}
