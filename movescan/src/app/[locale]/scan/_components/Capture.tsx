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
            className="min-h-11 px-3 text-sm text-white/55 underline-offset-4 hover:text-white hover:underline"
            onClick={() => onMode(isVideo ? "photos" : "video")}
          >
            {isVideo ? t.scan.photosLink : t.scan.videoLink}
          </button>
        </div>
      }
    >
      <h1 className="mt-6 font-display font-semibold text-4xl leading-[1.02] tracking-[-0.035em]">{t.scan.captureTitle}</h1>

      {/* viewfinder illustration: the motion users are about to make */}
      <div className="relative mt-6 aspect-[4/5] max-h-[44dvh] w-full [view-transition-name:ms-stage]" aria-hidden="true">
        <div className="h-full overflow-hidden rounded-[1.75rem]">
          <CameraView detections={detections} live={t.scan.mockLive} frame={t.scan.mockTime} />
        </div>
      </div>

      {error ? (
        <div role="alert" className="mt-6 rounded-2xl bg-night-800 p-4">
          <p className="font-semibold">{error.title}</p>
          {error.hint && <p className="mt-1 text-white/55">{error.hint}</p>}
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
            <li key={tip} className="flex items-baseline gap-3 text-white/75">
              <span className="text-xs text-sand">0{i + 1}</span>
              {tip}
            </li>
          ))}
        </ol>
      )}
    </Shell>
  );
}
