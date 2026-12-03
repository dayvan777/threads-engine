import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";
import { ScanFlow } from "./_components/ScanFlow";

export const metadata: Metadata = { robots: { index: false } };

export default async function ScanPage({ params }: PageProps<"/[locale]/scan">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const h = await headers();
  const geo = h.get("x-vercel-ip-country");
  const defaultCountry = geo && /^[A-Z]{2}$/.test(geo) ? geo : process.env.DEFAULT_COUNTRY || (locale === "de" ? "DE" : "GB");
  return <ScanFlow t={getDictionary(locale)} locale={locale} defaultCountry={defaultCountry} />;
}
