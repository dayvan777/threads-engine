"use client";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { Shell } from "./Shell";

function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="size-40 -rotate-90" aria-hidden="true">
      <circle cx="60" cy="60" r={r} className="fill-none stroke-white/10" strokeWidth="8" />
      <circle
        cx="60" cy="60" r={r}
        className="fill-none stroke-lime transition-[stroke-dashoffset] duration-500 ease-out"
        strokeWidth="8" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))}
      />
    </svg>
  );
}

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

  return (
    <Shell dark step={3}>
      <div className="flex flex-1 flex-col items-center justify-center text-center" aria-live="polite">
        <div className="relative">
          <Ring value={value} />
          <span className="tabular absolute inset-0 grid place-items-center text-3xl font-semibold">
            {Math.round(value * 100)}%
          </span>
        </div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t.scan.analyzingTitle}</h1>
        <p className="mt-2 min-h-6 font-mono text-sm text-lime">{label}</p>
        {phase === "analyzing" && <p className="mt-4 max-w-xs text-sm text-ink-300">{t.scan.analyzingNote}</p>}

        {thumbs.length > 0 && (
          <div className="relative mt-8 grid w-full grid-cols-4 gap-1.5 overflow-hidden rounded-2xl">
            {thumbs.slice(0, 12).map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- local object URLs
              <img key={src} src={src} alt="" className="aspect-square w-full object-cover opacity-70" style={{ animationDelay: `${i * 40}ms` }} />
            ))}
            {phase === "analyzing" && (
              <div className="ms-scanline pointer-events-none absolute inset-0">
                <div className="h-0.5 w-full bg-lime shadow-[0_0_24px_4px_rgba(163,230,53,0.6)]" />
              </div>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
