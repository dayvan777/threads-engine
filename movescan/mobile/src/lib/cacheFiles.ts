/**
 * Cache sub-folders our native modules write temporary media to, as named in their iOS sources:
 * expo-camera (recordings, photos), expo-image-picker (picked photos), expo-image-manipulator
 * (frames), expo-video-thumbnails (video stills), expo-print (shared PDFs).
 */
export const APP_CACHE_FOLDERS = ["Camera", "ImagePicker", "ImageManipulator", "VideoThumbnails", "Print"] as const;

/**
 * expo-image-picker builds its folder as `caches + (hasSuffix("/") ? "" : "/ImagePicker")`, so with a
 * trailing slash its files land in the cache root as `<UUID>.<ext>`. This matches those names only.
 */
export function isGeneratedMediaName(name: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|heic|heif|gif|webp|tiff?|bmp|mov|mp4|m4v)$/i.test(name);
}

/** True for a file strictly inside the app's cache directory — the only files we ever delete. */
export function isCacheFile(uri: string, cacheDir: string | null): boolean {
  if (!cacheDir || !uri.startsWith(cacheDir) || uri.length === cacheDir.length) return false;
  return !uri.slice(cacheDir.length).split("/").includes("..");
}
