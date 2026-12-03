"use client";
import { Images, Video } from "lucide-react";
import { useMemo, useRef } from "react";
import { buttonClass } from "@/components/Button";
import type { Dict } from "@/lib/i18n";
import { CameraView } from "@/components/landing/CameraView";
import { detectionsFor } from "@/components/landing/HeroVisual";
import { sampleInventory } from "@/content/sampleInventory";
import type { Locale } from "@/domain/funFacts";
import { Shell } from "./Shell";

export type CaptureMode = "video" | "photos";

export function Capture({
  t, locale, mode, error, onMode, onFiles,
}: {
  t: Dict;
  locale: Locale;
  mode: CaptureMode;
  error: { title: string; hint?: string; toPhotos?: boolean } | null;
  onMode: (m: CaptureMode) => void;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const isVideo = mode === "video";
  const detections = useMemo(() => detectionsFor(sampleInventory(locale), locale), [locale]);

  return (
    <Shell
      dark
      step={2}
      footer={
        <div className="flex flex-col items-center gap-1">
          <label className={buttonClass("primary", "w-full cursor-pointer")}>
            {isVideo ? <Video className="size-5" aria-hidden="true" /> : <Images className="size-5" aria-hidden="true" />}
            {isVideo ? t.scan.recordCta : t.scan.photosCta}
            <input
              ref={input}
              key={mode}
              type="file"
              className="sr-only"
              data-testid={isVideo ? "video-input" : "photo-input"}
              accept={isVideo ? "video/*" : "image/*"}
              {...(isVideo ? { capture: "environment" as const } : { multiple: true })}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                if (files.length) onFiles(files);
              }}
            />
          </label>
          <button
            type="button"
            className="min-h-11 px-3 text-sm text-ink-300 underline-offset-4 hover:text-white hover:underline"
            onClick={() => onMode(isVideo ? "photos" : "video")}
          >
            {isVideo ? t.scan.photosLink : t.scan.videoLink}
          </button>
        </div>
      }
    >
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{t.scan.captureTitle}</h1>

      {/* viewfinder illustration: the motion users are about to make */}
      <div className="relative mx-auto mt-6 aspect-[360/600] max-h-[46dvh] overflow-hidden rounded-3xl ring-1 ring-white/10" aria-hidden="true">
        <CameraView detections={detections} live={t.scan.mockLive} frame={t.scan.mockTime} />
        <div className="ms-scanline pointer-events-none absolute inset-0">
          <div className="h-0.5 w-full bg-lime shadow-[0_0_24px_4px_rgba(163,230,53,0.5)]" />
        </div>
      </div>

      {error ? (
        <div role="alert" className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="font-semibold">{error.title}</p>
          {error.hint && <p className="mt-1 text-ink-300">{error.hint}</p>}
          {error.toPhotos && (
            <button type="button" className={buttonClass("primary", "mt-4 w-full")} onClick={() => onMode("photos")}>
              <Images className="size-5" aria-hidden="true" />
              {t.scan.usePhotos}
            </button>
          )}
        </div>
      ) : (
        <ol className="mt-6 space-y-3">
          {t.scan.captureTips.map((tip, i) => (
            <li key={tip} className="flex items-baseline gap-3 text-ink-200">
              <span className="font-mono text-sm text-lime">0{i + 1}</span>
              {tip}
            </li>
          ))}
        </ol>
      )}
    </Shell>
  );
}
