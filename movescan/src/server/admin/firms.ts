import { z } from "zod";
import { approveFirm, pendingFirms, type PendingFirm } from "@/server/market/firms";
import type { MarketDeps } from "@/server/market/types";
import { ServiceError } from "@/server/scans/service";
import { checkAdmin } from "./stats";

type Deps = Pick<MarketDeps, "store" | "now">;

async function admin(getUserId: () => Promise<string | null>, deps: Deps) {
  const r = await checkAdmin(getUserId, deps.store);
  if (r.kind === "login") throw new ServiceError("unauthorized");
  if (r.kind === "not_found") throw new ServiceError("forbidden");
}

/** Firms waiting for approval, oldest first. Admins only. */
export async function pendingFirmsAsAdmin(getUserId: () => Promise<string | null>, deps: Deps): Promise<PendingFirm[]> {
  await admin(getUserId, deps);
  return pendingFirms(deps);
}

const ApproveSchema = z.object({ firmId: z.uuid() });

/** "Freigeben": only a signed-in admin; from then on the firm is matched and its link and page are live. */
export async function approveFirmAsAdmin(getUserId: () => Promise<string | null>, deps: Deps, input: unknown): Promise<{ ok: true }> {
  await admin(getUserId, deps);
  const v = ApproveSchema.safeParse(input);
  if (!v.success) throw new ServiceError("invalid");
  return approveFirm(deps, v.data.firmId);
}
