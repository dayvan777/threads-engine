import { z } from "zod";

export const MAX_FRAMES = 30;

/** Optional user room tag per frame; blank strings become null. */
export const FrameRoomsSchema = z.array(
  z.union([z.string().trim().max(40).transform((s) => (s === "" ? null : s)), z.null()]),
).max(MAX_FRAMES);

/** POST /api/scans body. `frameRooms`, when given, must have one entry per frame. */
export const CreateScanBodySchema = z
  .object({
    turnstileToken: z.string().max(4096),
    locale: z.enum(["de", "en"]),
    frameCount: z.number().int().min(1).max(MAX_FRAMES),
    frameRooms: FrameRoomsSchema.optional(),
  })
  .refine((b) => b.frameRooms === undefined || b.frameRooms.length === b.frameCount, {
    path: ["frameRooms"],
    message: "frameRooms length must equal frameCount",
  });

/** Stored hints (nullable column) as one entry per frame; anything missing or mismatched is "no hint". */
export function frameRoomsFor(stored: (string | null)[] | null | undefined, frameCount: number): (string | null)[] {
  if (!stored || stored.length !== frameCount) return Array.from({ length: frameCount }, () => null);
  return stored;
}
