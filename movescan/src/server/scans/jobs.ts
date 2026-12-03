import { timingSafeEqual } from "node:crypto";
import type { Mailer } from "@/server/email/resend";
import { analyzeScan, type ScanDeps } from "./service";

export type JobDeps = ScanDeps & { mail: Mailer; appUrl: string };

const DAY = 24 * 3600_000;

export async function cleanupFrames(deps: JobDeps, batch = 200) {
  const before = new Date(deps.now().getTime() - DAY);
  let cleaned = 0;
  for (const row of await deps.store.listScansForCleanup(before, batch)) {
    await deps.storage.deleteFrames(row.id, row.frameCount);
    const expired = row.status === "queued" || row.status === "created";
    await deps.store.updateScan(row.id, {
      framesDeletedAt: deps.now(),
      ...(expired ? { status: "failed" as const, failReason: "frames_expired" as const } : {}),
    });
    if (expired && row.status === "queued" && row.notifyEmail) {
      await deps.mail(row.notifyEmail, row.locale, "expired", `${deps.appUrl}/${row.locale}/scan`).catch(console.error);
    }
    cleaned++;
  }
  return { cleaned };
}

export async function processQueue(deps: JobDeps, limit = 50) {
  let done = 0;
  const queued = await deps.store.listQueuedScans(limit);
  for (const [i, row] of queued.entries()) {
    const r = await analyzeScan(deps, { scanId: row.id, trusted: true });
    if (r.status === "queued") return { done, stillQueued: queued.length - i };
    if (r.status === "done") {
      done++;
      if (row.notifyEmail) {
        await deps.mail(row.notifyEmail, row.locale, "ready", `${deps.appUrl}/s/${row.shareSlug}`).catch(console.error);
      }
    }
  }
  return { done, stillQueued: 0 };
}

export function cronAuthorized(req: Request, secret: string) {
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${secret}`);
  return secret.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
