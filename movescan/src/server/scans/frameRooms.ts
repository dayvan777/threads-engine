import { z } from "zod";

export const MAX_FRAMES = 30;

const MAX_TAG = 40;

/** A room tag as the prompt may see it: control characters and newlines become spaces, runs collapse, capped at 40. */
export function cleanRoomTag(s: string): string | null {
  // eslint-disable-next-line no-control-regex
  const t = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TAG).trim();
  return t === "" ? null : t;
}

/** Optional user room tag per frame; blank strings become null. */
export const FrameRoomsSchema = z.array(
  z.union([z.string().trim().max(MAX_TAG).transform(cleanRoomTag), z.null()]),
).max(MAX_FRAMES);

/** POST /api/scans body. `frameRooms`, when given, must have one entry per frame. */
export const CreateScanBodySchema = z
  .object({
    turnstileToken: z.string().max(4096),
    locale: z.enum(["de", "en"]),
    frameCount: z.number().int().min(1).max(MAX_FRAMES),
    frameRooms: FrameRoomsSchema.optional(),
    /** slug of the firm whose customer link started this scan */
    firmSlug: z.string().max(60).optional(),
  })
  .refine((b) => b.frameRooms === undefined || b.frameRooms.length === b.frameCount, {
    path: ["frameRooms"],
    message: "frameRooms length must equal frameCount",
  });

/** Stored hints (nullable column) as one entry per frame; anything missing or mismatched is "no hint". */
export function frameRoomsFor(stored: (string | null)[] | null | undefined, frameCount: number): (string | null)[] {
  if (!stored || stored.length !== frameCount) return Array.from({ length: frameCount }, () => null);
  return stored.map((r) => (r === null ? null : cleanRoomTag(r)));
}
