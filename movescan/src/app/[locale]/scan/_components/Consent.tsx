"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { Dict } from "@/lib/i18n";
import { Shell } from "./Shell";

export function Consent({ t, onAccept }: { t: Dict; onAccept: () => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Shell
      dark
      step={1}
      footer={
        <Button className="w-full" disabled={!checked} onClick={onAccept}>
          {t.scan.consentCta}
        </Button>
      }
    >
      <h1 className="mt-10 font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{t.scan.consentTitle}</h1>
      <ul className="mt-6 space-y-4">
        {t.scan.consentPoints.map((p) => (
          <li key={p} className="flex gap-3 text-lg leading-snug text-white/75">
            <Check className="mt-1 size-5 shrink-0 text-sand" strokeWidth={1.75} aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>
      <label className="mt-auto flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-night-800 p-4 transition-colors has-[:checked]:border-sand/60">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-sand"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <span className="leading-snug">{t.scan.consentCheck}</span>
      </label>
    </Shell>
  );
}
