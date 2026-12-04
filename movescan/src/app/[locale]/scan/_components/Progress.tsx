"use client";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { Shell } from "./Shell";

function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="size-56 -rotate-90" aria-hidden="true">
      <circle cx="60" cy="60" r={r} className="fill-none stroke-white/[0.08]" strokeWidth="2.5" />
      <circle
        cx="60" cy="60" r={r}
        className="fill-none stroke-sand transition-[stroke-dashoffset] duration-700 ease-out"
        strokeWidth="2.5" strokeLinecap="round"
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
        <div className="relative [view-transition-name:ms-stage]">
          <Ring value={value} />
          <span className="absolute inset-0 grid place-items-center">
            <span>
              <span className="tabular block text-6xl font-extralight tracking-[-0.04em]">{Math.round(value * 100)}<span className="text-2xl text-white/45">%</span></span>
            </span>
          </span>
        </div>
        <h1 className="mt-10 font-serif text-4xl tracking-[-0.01em]">{t.scan.analyzingTitle}</h1>
        <p className="mt-2 min-h-6 font-mono text-xs uppercase tracking-[0.12em] text-sand">{label}</p>
        {phase === "analyzing" && <p className="mt-4 max-w-xs text-sm font-light text-white/50">{t.scan.analyzingNote}</p>}

        {thumbs.length > 0 && (
          <div className="relative mt-10 grid w-full grid-cols-4 gap-1 overflow-hidden rounded-[1.25rem]">
            {thumbs.slice(0, 12).map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- local object URLs
              <img key={src} src={src} alt="" className="aspect-square w-full object-cover opacity-60" style={{ animationDelay: `${i * 40}ms` }} />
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
