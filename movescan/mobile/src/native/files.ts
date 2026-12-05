import { cacheDirectory, deleteAsync, FileSystemUploadType, readDirectoryAsync, uploadAsync } from "expo-file-system/legacy";
import type { Uploader } from "~/lib/api";
import { APP_CACHE_FOLDERS, isCacheFile, isGeneratedMediaName } from "~/lib/cacheFiles";

/** PUTs one JPEG frame to its signed storage URL; `x-upsert` lets a retry overwrite a partial upload. */
export const uploadFrame: Uploader = async (url, fileUri) => {
  const res = await uploadAsync(url, fileUri, {
    httpMethod: "PUT",
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: { "content-type": "image/jpeg", "x-upsert": "true" },
  });
  return res.status;
};

/** Best-effort removal of temporary files; anything outside the app cache is left alone. */
export async function deleteCacheFiles(uris: readonly string[]): Promise<void> {
  await Promise.all(
    uris
      .filter((u) => isCacheFile(u, cacheDirectory))
      .map((u) => deleteAsync(u, { idempotent: true }).catch(() => {})),
  );
}

/**
 * Removes temporary media a previous launch left behind (e.g. iOS killed the app mid-scan).
 * Call only while no scan is running: nothing here is needed to resume a saved scan.
 */
export async function sweepAppCache(): Promise<void> {
  if (!cacheDirectory) return;
  const root = cacheDirectory.endsWith("/") ? cacheDirectory : `${cacheDirectory}/`;
  const list = (dir: string) => readDirectoryAsync(dir).catch(() => [] as string[]);
  const uris: string[] = [];
  for (const folder of APP_CACHE_FOLDERS) {
    const dir = `${root}${folder}/`;
    for (const name of await list(dir)) uris.push(dir + name);
  }
  for (const name of await list(root)) if (isGeneratedMediaName(name)) uris.push(root + name);
  await deleteCacheFiles(uris);
}
