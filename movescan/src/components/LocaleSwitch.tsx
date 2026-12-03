"use client";
import { usePathname, useRouter } from "next/navigation";
import type { Locale } from "@/domain/funFacts";

export function LocaleSwitch({ locale, label, title }: { locale: Locale; label: string; title: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const other: Locale = locale === "de" ? "en" : "de";
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className="min-h-11 min-w-11 rounded-full px-3 text-sm font-semibold opacity-80 hover:opacity-100"
      onClick={() => {
        document.cookie = `locale=${other}; path=/; max-age=31536000; samesite=lax`;
        router.push(pathname.replace(/^\/(de|en)(?=\/|$)/, `/${other}`) + window.location.search);
      }}
    >
      {label}
    </button>
  );
}
