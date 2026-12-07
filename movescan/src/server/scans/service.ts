import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { InventorySchema, type Item, type PriceGuide, type Totals } from "@/domain/inventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import type { ScanModel } from "@/lib/config";
import type { Analyzer, FrameInput } from "@/server/ai/analyzer";
import { reserveBudget, settleBudget } from "@/server/guards/budget";
import { frameRoomsFor, FrameRoomsSchema, MAX_FRAMES } from "./frameRooms";
import { checkScanQuota } from "@/server/guards/quota";
import type { FailReason, ScanRow, Store } from "@/server/store/types";

export type ServiceErrorCode =
  | "captcha" | "device_limit" | "ip_limit" | "not_found" | "unauthorized" | "forbidden" | "invalid" | "conflict";

export class ServiceError extends Error {
  constructor(public readonly code: ServiceErrorCode) {
    super(code);
  }
}

export interface FrameStorage {
  createUploadUrls(scanId: string, count: number): Promise<string[]>;
  /** null when any frame is missing */
  readFrames(scanId: string, count: number): Promise<FrameInput[] | null>;
  deleteFrames(scanId: string, count: number): Promise<void>;
}

export type ScanDeps = {
  store: Store;
  analyzer: Analyzer;
  storage: FrameStorage;
  verifyCaptcha: (token: string) => Promise<boolean>;
  now: () => Date;
  config: {
    scanModel: ScanModel;
    dailyAiBudgetEur: number;
    usdPerEur: number;
    scansPerDevice: number;
    scansPerIp: number;
  };
};

export { MAX_FRAMES } from "./frameRooms";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const token = (bytes: number) => randomBytes(bytes).toString("base64url");

export function tokenMatches(row: ScanRow, editToken: string) {
  const a = Buffer.from(sha256(editToken), "hex");
  const b = Buffer.from(row.editTokenHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

async function ownScan(store: Store, scanId: string, editToken: string): Promise<ScanRow> {
  const row = await store.getScanById(scanId);
  if (!row) throw new ServiceError("not_found");
  if (!tokenMatches(row, editToken)) throw new ServiceError("unauthorized");
  return row;
}

const withPrice = (row: Pick<ScanRow, "country">, totals: Totals): PriceGuide | undefined =>
  row.country === "DE" ? priceGuideDE(totals) : undefined;

// ---------- create ----------

export async function createScan(
  deps: ScanDeps,
  input: {
    turnstileToken: string;
    deviceId: string;
    ipHash: string;
    locale: Locale;
    country: string | null;
    frameCount: number;
    frameRooms?: (string | null)[];
    /** customer link of a firm; an unknown or not yet approved firm is ignored */
    firmSlug?: string;
  },
) {
  if (!Number.isInteger(input.frameCount) || input.frameCount < 1 || input.frameCount > MAX_FRAMES) {
    throw new ServiceError("invalid");
  }
  const rooms = input.frameRooms === undefined ? undefined : FrameRoomsSchema.safeParse(input.frameRooms);
  if (rooms && (!rooms.success || rooms.data.length !== input.frameCount)) throw new ServiceError("invalid");
  if (!(await deps.verifyCaptcha(input.turnstileToken))) throw new ServiceError("captcha");

  const quota = await checkScanQuota(
    deps.store,
    { deviceId: input.deviceId, ipHash: input.ipHash },
    deps.now(),
    { perDevice: deps.config.scansPerDevice, perIp: deps.config.scansPerIp },
  );
  if (!quota.ok) throw new ServiceError(quota.reason);

  const linked = input.firmSlug ? await deps.store.getFirmBySlug(input.firmSlug) : null;
  // only an approved firm's link tags the scan (and so routes its request to that firm)
  const firm = linked?.approvedAt ? linked : null;
  const editToken = token(32);
  const row = await deps.store.insertScan({
    shareSlug: token(8).slice(0, 10),
    editTokenHash: sha256(editToken),
    deviceId: input.deviceId,
    ipHash: input.ipHash,
    locale: input.locale,
    country: input.country,
    frameCount: input.frameCount,
    frameRooms: rooms?.success ? rooms.data : null,
    firmId: firm?.id ?? null,
  });
  const uploadUrls = await deps.storage.createUploadUrls(row.id, input.frameCount);
  return { scanId: row.id, shareSlug: row.shareSlug, editToken, uploadUrls };
}

// ---------- analyze ----------

export type AnalyzeOutcome =
  | { status: "done"; items: Item[]; totals: Totals; priceGuide?: PriceGuide }
  | { status: "queued" }
  | { status: "analyzing" }
  | { status: "created" }
  | { status: "failed"; reason: FailReason };

function outcomeOf(row: ScanRow): AnalyzeOutcome {
  switch (row.status) {
    case "done": {
      const totals = row.totals ?? computeTotals(row.items ?? []);
      const pg = withPrice(row, totals);
      return { status: "done", items: row.items ?? [], totals, ...(pg ? { priceGuide: pg } : {}) };
    }
    case "failed":
      return { status: "failed", reason: row.failReason ?? "ai_error" };
    default:
      return { status: row.status };
  }
}

/** Runs the AI step at most once per claim. Also used by the queue cron (skipToken). */
export async function analyzeScan(
  deps: ScanDeps,
  input: { scanId: string; editToken: string } | { scanId: string; trusted: true },
): Promise<AnalyzeOutcome> {
  const row =
    "trusted" in input
      ? await deps.store.getScanById(input.scanId)
      : await ownScan(deps.store, input.scanId, input.editToken);
  if (!row) throw new ServiceError("not_found");

  if (!(await deps.store.claimScanForAnalysis(row.id))) {
    return outcomeOf((await deps.store.getScanById(row.id)) ?? row);
  }

  const fail = async (reason: FailReason, extra: { model?: string; costMicroUsd?: number } = {}) => {
    await deps.store.updateScan(row.id, {
      status: "failed",
      failReason: reason,
      ...(extra.model ? { model: extra.model } : {}),
      ...(extra.costMicroUsd ? { costMicroUsd: row.costMicroUsd + extra.costMicroUsd } : {}),
    });
    return { status: "failed", reason } as const;
  };

  if (row.framesDeletedAt) return fail("frames_expired");

  const budget = await reserveBudget(deps.store, deps.config.scanModel, deps.now(), deps.config);
  if (!budget.ok) {
    await deps.store.updateScan(row.id, { status: "queued" });
    return { status: "queued" };
  }

  const frames = await deps.storage.readFrames(row.id, row.frameCount).catch(() => null);
  if (!frames) {
    await settleBudget(deps.store, budget.day, budget.reservedMicroUsd, 0);
    return fail("frames_missing");
  }

  let result;
  try {
    result = await deps.analyzer.analyze(frames, row.locale, frameRoomsFor(row.frameRooms, row.frameCount));
  } catch {
    await settleBudget(deps.store, budget.day, budget.reservedMicroUsd, 0);
    return fail("ai_error");
  }
  await settleBudget(deps.store, budget.day, budget.reservedMicroUsd, result.costMicroUsd);

  if (!result.ok) return fail(result.reason, result);

  const totals = computeTotals(result.items);
  await deps.store.updateScan(row.id, {
    status: "done",
    failReason: null,
    items: result.items,
    totals,
    model: result.model,
    costMicroUsd: row.costMicroUsd + result.costMicroUsd,
  });
  // The images have done their job: delete them now instead of waiting for the 24 h cleanup.
  // If this fails, the cleanup job still removes them later.
  try {
    await deps.storage.deleteFrames(row.id, row.frameCount);
    await deps.store.updateScan(row.id, { framesDeletedAt: deps.now() });
  } catch (e) {
    console.error("frame deletion after analysis failed", e);
  }
  const pg = withPrice(row, totals);
  return { status: "done", items: result.items, totals, ...(pg ? { priceGuide: pg } : {}) };
}

// ---------- edit ----------

export async function getOwnScan(deps: Pick<ScanDeps, "store">, input: { scanId: string; editToken: string }) {
  const row = await ownScan(deps.store, input.scanId, input.editToken);
  return { shareSlug: row.shareSlug, locale: row.locale, notifyEmail: row.notifyEmail, ...outcomeOf(row) };
}

export async function updateInventory(
  deps: Pick<ScanDeps, "store">,
  input: { scanId: string; editToken: string; items: unknown },
) {
  const row = await ownScan(deps.store, input.scanId, input.editToken);
  if (row.status !== "done" && row.status !== "failed") throw new ServiceError("conflict");
  const parsed = InventorySchema.safeParse(input.items);
  if (!parsed.success) throw new ServiceError("invalid");
  const items = parsed.data;
  const totals = computeTotals(items);
  await deps.store.updateScan(row.id, { items, totals, status: "done", failReason: null });
  const pg = withPrice(row, totals);
  return { items, totals, ...(pg ? { priceGuide: pg } : {}) };
}

const EmailSchema = z.email().max(254);

export async function setNotifyEmail(
  deps: Pick<ScanDeps, "store">,
  input: { scanId: string; editToken: string; email: string },
) {
  const row = await ownScan(deps.store, input.scanId, input.editToken);
  const email = EmailSchema.safeParse(input.email.trim().toLowerCase());
  if (!email.success) throw new ServiceError("invalid");
  await deps.store.updateScan(row.id, { notifyEmail: email.data });
}

export async function recordShare(deps: Pick<ScanDeps, "store">, input: { scanId: string }) {
  const row = await deps.store.getScanById(input.scanId);
  if (!row) throw new ServiceError("not_found");
  await deps.store.incrementShare(row.id);
}

// ---------- public ----------

export type PublicScan = {
  items: Item[];
  totals: Totals;
  priceGuide?: PriceGuide;
  locale: Locale;
  createdAt: string;
};

export async function getPublicScan(store: Store, slug: string): Promise<PublicScan | null> {
  const row = await store.getScanBySlug(slug);
  if (!row || row.status !== "done" || !row.items) return null;
  const totals = row.totals ?? computeTotals(row.items);
  const pg = withPrice(row, totals);
  return {
    items: row.items,
    totals,
    ...(pg ? { priceGuide: pg } : {}),
    locale: row.locale,
    createdAt: row.createdAt.toISOString(),
  };
}

export const hashIp = (ip: string, salt: string) => sha256(`${ip}|${salt}`);
