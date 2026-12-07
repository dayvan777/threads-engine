import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FrameStorage } from "@/server/scans/service";

export const FRAMES_BUCKET = "scan-frames";
const path = (scanId: string, i: number) => `${scanId}/${i}.jpg`;

export function supabaseFrameStorage(db: SupabaseClient): FrameStorage {
  const bucket = () => db.storage.from(FRAMES_BUCKET);
  return {
    async createUploadUrls(scanId, count) {
      return Promise.all(
        Array.from({ length: count }, async (_, i) => {
          const { data, error } = await bucket().createSignedUploadUrl(path(scanId, i), { upsert: true });
          if (error || !data) throw error ?? new Error("signed upload url failed");
          return data.signedUrl;
        }),
      );
    },
    async readFrames(scanId, count) {
      const frames = await Promise.all(
        Array.from({ length: count }, async (_, i) => {
          const { data, error } = await bucket().download(path(scanId, i));
          if (error || !data) return null;
          return { mediaType: "image/jpeg" as const, base64: Buffer.from(await data.arrayBuffer()).toString("base64") };
        }),
      );
      return frames.every((f) => f !== null) ? frames : null;
    },
    async deleteFrames(scanId, count) {
      const { error } = await bucket().remove(Array.from({ length: count }, (_, i) => path(scanId, i)));
      if (error) throw error;
    },
  };
}

/** Short-lived read URLs for a scan's frames (firm dashboard). Fails when any frame is gone. */
export async function signedFrameUrls(db: SupabaseClient, scanId: string, count: number, ttlSeconds = 900): Promise<string[]> {
  const paths = Array.from({ length: count }, (_, i) => path(scanId, i));
  const { data, error } = await db.storage.from(FRAMES_BUCKET).createSignedUrls(paths, ttlSeconds);
  if (error || !data) throw error ?? new Error("signed urls failed");
  return data.map((d) => {
    if (!d.signedUrl) throw new Error("frame missing");
    return d.signedUrl;
  });
}
