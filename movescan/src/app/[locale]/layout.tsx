import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontClasses } from "../fonts";
import { getDictionary, isLocale } from "@/lib/i18n";
import { ConsentBanner } from "@/components/ConsentBanner";

export function generateStaticParams() {
  return [{ locale: "de" }, { locale: "en" }];
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    title: { default: `${t.brand} — ${t.landing.eyebrow}`, template: `%s · ${t.brand}` },
    description: t.landing.lead,
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    alternates: { languages: { de: "/de", en: "/en" } },
  };
}

export const viewport: Viewport = { themeColor: "#05070a", width: "device-width", initialScale: 1 };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${fontClasses} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <ConsentBanner t={getDictionary(locale)} locale={locale} />
      </body>
    </html>
  );
}
