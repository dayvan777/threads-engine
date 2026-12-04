"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { analytics } from "@/lib/analytics";
import type { Dict } from "@/lib/i18n";

const KEY = "movescan:consent";
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const write = (v: "granted" | "denied") => {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* banner will ask again next visit */
  }
};

export function ConsentBanner({ t, locale }: { t: Dict; locale: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const v = read();
    if (v === "granted") void analytics.grant();
    else if (v === null) queueMicrotask(() => setOpen(true));
  }, []);
  if (!open) return null;

  const choose = (v: "granted" | "denied") => {
    write(v);
    setOpen(false);
    if (v === "granted") void analytics.grant();
  };

  return (
    <div role="dialog" aria-label={t.consent.more} className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-night-800 p-4 shadow-[0_-8px_24px_-12px_rgba(16,28,45,0.25)]">
      <div className="mx-auto flex max-w-lg flex-col gap-3">
        <p className="text-sm leading-relaxed text-text">
          {t.consent.text}{" "}
          <Link href={`/${locale}/datenschutz`} className="underline underline-offset-2">{t.consent.more}</Link>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => choose("denied")} className="min-h-11 rounded-full border border-white/10 px-4 text-sm font-semibold">{t.consent.decline}</button>
          <button type="button" onClick={() => choose("granted")} className="min-h-11 rounded-full border border-white/10 px-4 text-sm font-semibold">{t.consent.accept}</button>
        </div>
      </div>
    </div>
  );
}
