import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

describe("supabaseFrameStorage.createUploadUrls", () => {
  it("signs every frame url with upsert so a retried upload can overwrite", async () => {
    const { supabaseFrameStorage } = await import("@/server/storage/supabaseFrames");
    const createSignedUploadUrl = vi.fn(async (p: string) => ({ data: { signedUrl: `https://x/${p}`, token: "t", path: p }, error: null }));
    const db = { storage: { from: () => ({ createSignedUploadUrl }) } } as unknown as SupabaseClient;
    const urls = await supabaseFrameStorage(db).createUploadUrls("scan1", 2);
    expect(urls).toEqual(["https://x/scan1/0.jpg", "https://x/scan1/1.jpg"]);
    expect(createSignedUploadUrl).toHaveBeenCalledWith("scan1/0.jpg", { upsert: true });
    expect(createSignedUploadUrl).toHaveBeenCalledWith("scan1/1.jpg", { upsert: true });
  });
});
