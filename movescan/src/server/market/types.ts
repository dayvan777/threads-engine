import type { Store } from "@/server/store/types";

export type MarketDeps = {
  store: Store;
  now: () => Date;
  /** Signed URLs for the scan's frames; only called while the frames still exist. Optional (none → no frames). */
  frameUrls?: (scanId: string, count: number) => Promise<string[]>;
};
