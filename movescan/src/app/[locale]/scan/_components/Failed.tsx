"use client";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/Button";
import type { Dict } from "@/lib/i18n";
import type { FailReason } from "@/server/store/types";
import { Shell } from "./Shell";

export function Failed({
  t, reason, onRetry, onManual, onNewScan,
}: { t: Dict; reason: FailReason; onRetry: (() => void) | null; onManual: () => void; onNewScan: () => void }) {
  return (
    <Shell
      footer={
        <div className="flex flex-col gap-2">
          {onRetry ? (
            <Button onClick={onRetry}><RotateCcw className="size-5" aria-hidden="true" />{t.scan.retry}</Button>
          ) : (
            <Button onClick={onNewScan}>{t.scan.newScan}</Button>
          )}
          <Button variant="outline" onClick={onManual}>{t.scan.manual}</Button>
        </div>
      }
    >
      <h1 className="mt-10 font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{t.scan.failedTitle}</h1>
      <p role="alert" className="mt-3 text-lg leading-relaxed text-white/55">{t.scan.failedReasons[reason]}</p>
    </Shell>
  );
}
