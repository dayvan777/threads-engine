"use client";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { Shell } from "./Shell";

export function Progress({
  t, phase, uploaded = 0, total = 0, thumbs,
}: {
  t: Dict;
  phase: "preparing" | "uploading" | "analyzing";
  uploaded?: number;
  total?: number;
  thumbs: string[];
}) {
  // Analysis has no real progress signal: ease toward 92 % over ~50 s, never claim done.
  const [fake, setFake] = useState(0);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (phase !== "analyzing") return;
    const started = Date.now();
    const id = setInterval(() => {
      const s = (Date.now() - started) / 1000;
      setFake(0.92 * (1 - Math.exp(-s / 18)));
      setStep(Math.min(t.scan.analyzingSteps.length - 1, Math.floor(s / 8)));
    }, 250);
    return () => clearInterval(id);
  }, [phase, t.scan.analyzingSteps.length]);

  const value = phase === "uploading" && total ? uploaded / total : phase === "analyzing" ? fake : 0.04;
  const label =
    phase === "preparing" ? t.scan.preparing
      : phase === "uploading" ? fmt(t.scan.uploading, { done: uploaded, total })
        : t.scan.analyzingSteps[step];

  const pct = Math.round(value * 100);
  const steps = t.scan.analyzingSteps;

  // Big number, one line of what's happening, a thin bar, then the steps ticking off (Cal AI pattern).
  return (
    <Shell dark step={3}>
      <div className="flex flex-1 flex-col justify-center" aria-live="polite">
        <div className="text-center [view-transition-name:ms-stage]">
          <p className="tabular font-display text-[5.5rem] font-semibold leading-none tracking-[-0.045em]">
            {pct}<span className="text-[3rem] text-white/40">%</span>
          </p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-balance">{t.scan.analyzingTitle}</h1>
          <div className="mx-auto mt-7 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full rounded-full bg-sand transition-[width] duration-700 ease-out" style={{ width: `${Math.max(3, pct)}%` }} />
          </div>
          <p className="mt-3 min-h-5 text-sm text-white/55">{label}</p>
        </div>

        <ul className="mx-auto mt-9 w-full max-w-sm divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {steps.map((s, i) => {
            const done = phase === "analyzing" && i < step;
            const active = phase === "analyzing" && i === step;
            return (
              <li key={s} className={`flex items-center justify-between py-3.5 ${done || active ? "text-white" : "text-white/40"}`}>
                {s}
                {done ? (
                  <span className="grid size-5 place-items-center rounded-full bg-sand text-black">
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : (
                  <span className={`size-5 rounded-full border ${active ? "animate-pulse border-sand" : "border-white/15"}`} aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>

        {phase === "analyzing" && <p className="mx-auto mt-5 max-w-sm text-center text-sm text-white/45">{t.scan.analyzingNote}</p>}

        {thumbs.length > 0 && (
          <div className="relative mx-auto mt-8 grid w-full max-w-sm grid-cols-6 gap-1 overflow-hidden rounded-xl">
            {thumbs.slice(0, 6).map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- local object URLs
              <img key={src} src={src} alt="" className="aspect-square w-full object-cover opacity-50" />
            ))}
            {phase === "analyzing" && (
              <div className="ms-scanline pointer-events-none absolute inset-0">
                <div className="h-px w-full bg-white/80 shadow-[0_0_14px_2px_rgba(255,255,255,0.35)]" />
              </div>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
