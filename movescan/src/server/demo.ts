import "server-only";
import { sampleInventory } from "@/content/sampleInventory";
import type { Analyzer, FrameInput } from "@/server/ai/analyzer";
import type { FrameStorage } from "@/server/scans/service";

/**
 * Demo mode (MOVESCAN_DEMO=1, never in production): no Supabase, no Anthropic key.
 * Frames are PUT to our own /api/demo/frames route and kept in memory.
 */
const g = globalThis as unknown as { __msFrames?: Map<string, Buffer> };
export const demoFrames = (g.__msFrames ??= new Map<string, Buffer>());

export function demoFrameStorage(): FrameStorage {
  return {
    // Same-origin relative URLs: work on any host or port (preview deployments have no fixed app URL).
    createUploadUrls: async (scanId, n) =>
      Array.from({ length: n }, (_, i) => `/api/demo/frames/${scanId}/${i}`),
    readFrames: async (scanId, n) => {
      const out: FrameInput[] = [];
      for (let i = 0; i < n; i++) {
        const b = demoFrames.get(`${scanId}/${i}`);
        if (!b) return null;
        out.push({ mediaType: "image/jpeg", base64: b.toString("base64") });
      }
      return out;
    },
    deleteFrames: async (scanId, n) => {
      for (let i = 0; i < n; i++) demoFrames.delete(`${scanId}/${i}`);
    },
  };
}

export const demoInventory = sampleInventory;

export const demoAnalyzer: Analyzer = {
  async analyze(_frames, locale) {
    await new Promise((r) => setTimeout(r, 2500));
    return { ok: true, items: demoInventory(locale), model: "demo", costMicroUsd: 0 };
  },
};
