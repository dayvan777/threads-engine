import type { Item, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";

export const SCAN_STATUSES = ["created", "analyzing", "done", "failed", "queued"] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];
export type FailReason = "refused" | "no_items" | "invalid_output" | "frames_missing" | "frames_expired" | "ai_error";

export type ScanRow = {
  id: string;
  shareSlug: string;
  editTokenHash: string;
  deviceId: string;
  ipHash: string;
  locale: Locale;
  country: string | null;
  status: ScanStatus;
  failReason: FailReason | null;
  frameCount: number;
  /** optional user room tag per frame (same length as frameCount), null = no hint */
  frameRooms: (string | null)[] | null;
  items: Item[] | null;
  totals: Totals | null;
  model: string | null;
  /** integer micro-USD */
  costMicroUsd: number;
  notifyEmail: string | null;
  shareCount: number;
  createdAt: Date;
  framesDeletedAt: Date | null;
};

export type NewScan = Pick<
  ScanRow,
  "shareSlug" | "editTokenHash" | "deviceId" | "ipHash" | "locale" | "country" | "frameCount"
> & { frameRooms?: (string | null)[] | null };

export type ScanPatch = Partial<
  Pick<ScanRow, "status" | "failReason" | "items" | "totals" | "model" | "costMicroUsd" | "notifyEmail" | "country" | "framesDeletedAt">
>;

export type WaitlistEntry = {
  email: string;
  country: string;
  plz: string | null;
  moveMonth: string | null;
  locale: Locale;
  scanId: string | null;
};

export type ProviderInterest = {
  kind: "helper" | "driver" | "company";
  name: string;
  email: string;
  phone: string;
  plz: string;
  vehicle: "car" | "van_3_5t" | "truck_7_5t" | "truck_over_7_5t" | null;
};

export type AdminSnapshot = {
  scans: Array<Pick<ScanRow, "status" | "shareCount" | "country" | "createdAt" | "id">>;
  spend: Array<{ day: string; microUsd: number }>;
  waitlist: Array<Pick<WaitlistEntry, "country" | "plz" | "scanId">>;
  providers: Array<Pick<ProviderInterest, "kind" | "plz">>;
};

export interface Store {
  insertScan(s: NewScan): Promise<ScanRow>;
  getScanById(id: string): Promise<ScanRow | null>;
  getScanBySlug(slug: string): Promise<ScanRow | null>;
  /** Atomically moves created|failed|queued → analyzing. */
  claimScanForAnalysis(id: string): Promise<boolean>;
  updateScan(id: string, patch: ScanPatch): Promise<void>;
  incrementShare(id: string): Promise<void>;
  countScansSince(by: { deviceId: string } | { ipHash: string }, since: Date): Promise<number>;
  /** Atomic: true if spent+reserved+amount <= cap. Amounts in micro-USD. */
  reserveBudget(day: string, microUsd: number, capMicroUsd: number): Promise<boolean>;
  settleBudget(day: string, reservedMicroUsd: number, actualMicroUsd: number): Promise<void>;
  spentMicroUsd(day: string): Promise<{ spent: number; reserved: number }>;
  upsertWaitlist(w: WaitlistEntry): Promise<void>;
  upsertProviderInterest(p: ProviderInterest): Promise<void>;
  listScansForCleanup(createdBefore: Date, limit: number): Promise<ScanRow[]>;
  listQueuedScans(limit: number): Promise<ScanRow[]>;
  isAdmin(userId: string): Promise<boolean>;
  adminSnapshot(since: Date): Promise<AdminSnapshot>;
}
