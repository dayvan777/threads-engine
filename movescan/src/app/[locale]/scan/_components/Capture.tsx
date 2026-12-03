"use client";
import { Images, Video } from "lucide-react";
import { useRef } from "react";
import { buttonClass } from "@/components/Button";
import type { Dict } from "@/lib/i18n";
import { Shell } from "./Shell";

export type CaptureMode = "video" | "photos";

export function Capture({
  t, mode, error, onMode, onFiles,
}: {
  t: Dict;
  mode: CaptureMode;
  error: { title: string; hint?: string; toPhotos?: boolean } | null;
  onMode: (m: CaptureMode) => void;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const isVideo = mode === "video";

  return (
    <Shell
      dark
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
      <div className="relative mt-6 aspect-[4/3] overflow-hidden rounded-3xl bg-ink-800" aria-hidden="true">
        <div className="absolute inset-x-8 bottom-8 h-1/3 rounded-xl bg-ink-700/70" />
        <div className="absolute bottom-[calc(33%+2rem)] left-10 h-1/4 w-1/5 rounded-lg bg-ink-700/50" />
        <div className="ms-scanline absolute inset-0">
          <div className="h-0.5 w-full bg-lime shadow-[0_0_24px_4px_rgba(163,230,53,0.5)]" />
        </div>
        {["left-4 top-4 border-l-2 border-t-2", "right-4 top-4 border-r-2 border-t-2", "bottom-4 left-4 border-b-2 border-l-2", "bottom-4 right-4 border-b-2 border-r-2"].map((c) => (
          <span key={c} className={`absolute size-8 rounded-sm border-lime ${c}`} />
        ))}
      </div>

      {error ? (
        <div role="alert" className="mt-6 rounded-2xl border border-ink-700 bg-ink-800 p-4">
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
