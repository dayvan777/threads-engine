import { cacheDirectory, deleteAsync, FileSystemUploadType, uploadAsync } from "expo-file-system/legacy";
import type { Uploader } from "~/lib/api";
import { isCacheFile } from "~/lib/capture";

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
