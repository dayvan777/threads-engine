import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { getThumbnailAsync } from "expo-video-thumbnails";
import { JPEG_QUALITY, MAX_PHOTOS, MAX_SIDE, planVideoFrames, scaledSize } from "~/lib/frames";
import { deleteCacheFiles } from "~/native/files";

/** Re-encodes an image as JPEG q0.7, resizing only if its longest side exceeds 1024 px. */
async function toFrame(uri: string, width?: number, height?: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  let w = width;
  let h = height;
  if (w === undefined || h === undefined) {
    // Rendering applies EXIF orientation, so these are the displayed dimensions.
    const probe = await context.renderAsync();
    w = probe.width;
    h = probe.height;
  }
  if (Math.max(w, h) > MAX_SIDE) {
    const size = scaledSize(w, h);
    context.resize(size.w >= size.h ? { width: size.w } : { height: size.h });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

/** Sequential on purpose: keeps memory low on older iPhones. Thumbnails are deleted as soon as they are re-encoded. */
export async function videoToFrames(uri: string, durationSec: number): Promise<string[]> {
  const out: string[] = [];
  try {
    for (const time of planVideoFrames(durationSec)) {
      const thumb = await getThumbnailAsync(uri, { time });
      try {
        out.push(await toFrame(thumb.uri, thumb.width, thumb.height));
      } finally {
        await deleteCacheFiles([thumb.uri]);
      }
    }
  } catch (e) {
    await deleteCacheFiles(out); // a half-finished batch is useless; don't leave it in the cache
    throw e;
  }
  return out;
}

export async function photosToFrames(uris: string[]): Promise<string[]> {
  if (uris.length > MAX_PHOTOS) throw new RangeError("too many photos");
  const out: string[] = [];
  try {
    for (const uri of uris) out.push(await toFrame(uri));
  } catch (e) {
    await deleteCacheFiles(out);
    throw e;
  }
  return out;
}
