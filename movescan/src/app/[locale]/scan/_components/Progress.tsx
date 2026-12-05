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

  // Your own frames under a sweeping scan band (RockIn, Mody), then the number, one line of status and the
  // steps ticking off (Cal AI). The frames cycle so it's visibly *your* flat being looked at.
  const frames = thumbs.slice(0, 12);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (frames.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setShown((i) => (i + 1) % frames.length), 1400);
    return () => clearInterval(id);
  }, [frames.length]);

  return (
    <Shell dark step={3}>
      <div className="flex flex-1 flex-col justify-center" aria-live="polite">
        {frames.length > 0 && (
          <div className="relative mx-auto mb-8 aspect-[4/3] w-full max-w-sm overflow-hidden rounded-[1.75rem] bg-coal-800 [view-transition-name:ms-stage]" aria-hidden="true">
            {frames.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- local object URLs of the user's own frames
              <img key={src} src={src} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === shown ? "opacity-100" : "opacity-0"}`} />
            ))}
            <div className="absolute inset-0 bg-black/30" />
            {phase === "analyzing" && (
              <div className="ms-scanline pointer-events-none absolute inset-0">
                <div className="h-24 w-full bg-gradient-to-b from-transparent to-sand/25" />
                <div className="h-0.5 w-full bg-sand shadow-[0_0_18px_3px_rgba(232,189,140,0.55)]" />
              </div>
            )}
            <span className="pointer-events-none absolute inset-4">
              <span className="absolute left-0 top-0 size-5 rounded-tl-lg border-l-2 border-t-2 border-white/90" />
              <span className="absolute right-0 top-0 size-5 rounded-tr-lg border-r-2 border-t-2 border-white/90" />
              <span className="absolute bottom-0 left-0 size-5 rounded-bl-lg border-b-2 border-l-2 border-white/90" />
              <span className="absolute bottom-0 right-0 size-5 rounded-br-lg border-b-2 border-r-2 border-white/90" />
            </span>
            <span className="tabular absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white/85">
              {fmt(t.scan.frameOf, { n: shown + 1, total: frames.length })}
            </span>
          </div>
        )}

        <div className="text-center">
          <p className="tabular font-display text-[4.5rem] font-semibold leading-none tracking-[-0.045em]">
            {pct}<span className="text-[2.5rem] text-white/40">%</span>
          </p>
          <h1 className="mt-3 font-display text-[1.75rem] font-semibold tracking-[-0.03em] text-balance">{t.scan.analyzingTitle}</h1>
          <div className="mx-auto mt-6 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full rounded-full bg-sand transition-[width] duration-700 ease-out" style={{ width: `${Math.max(3, pct)}%` }} />
          </div>
          <p className="mt-3 min-h-5 text-sm text-white/55">{label}</p>
        </div>

        <ul className="mx-auto mt-7 w-full max-w-sm space-y-1">
          {steps.map((s, i) => {
            const done = phase === "analyzing" && i < step;
            const active = phase === "analyzing" && i === step;
            return (
              <li key={s} className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors duration-500 ${active ? "bg-coal-800 text-white" : done ? "text-white" : "text-white/40"}`}>
                {done ? (
                  <span className="grid size-5 place-items-center rounded-full bg-sand text-black">
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : (
                  <span className={`size-5 rounded-full border-2 ${active ? "animate-spin border-sand border-t-transparent" : "border-white/15"}`} aria-hidden="true" />
                )}
                {s}
              </li>
            );
          })}
        </ul>

        {phase === "analyzing" && <p className="mx-auto mt-5 max-w-sm text-center text-sm text-white/45">{t.scan.analyzingNote}</p>}
      </div>
    </Shell>
  );
}
