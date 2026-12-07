import "server-only";
import { appDeps, isDemoMode } from "@/server/deps";
import { sessionUserId } from "@/server/admin/auth";
import { signedFrameUrls } from "@/server/storage/supabaseFrames";
import { SupabaseStore } from "@/server/store/supabase";
import { DEMO_FIRM_USER_ID, ensureDemoFirms } from "./defaults";
import { requireFirm } from "./firms";
import type { MarketDeps } from "./types";
import { demoFrameUrls, ensureDemoRequests } from "./demoSeed";

/** Signed-in user of the firm area (Supabase Auth, same session reader as the admin pages). Demo mode: the seeded demo firm. */
export async function currentFirmUserId(): Promise<string | null> {
  return isDemoMode() ? DEMO_FIRM_USER_ID : sessionUserId();
}

export async function marketDeps(): Promise<MarketDeps> {
  const d = appDeps();
  const store = d.store;
  if (isDemoMode()) {
    await ensureDemoFirms(store);
    await ensureDemoRequests(store, d.now());
    return { store, now: d.now, frameUrls: (id: string) => demoFrameUrls(store, id) };
  }
  return {
    store,
    now: d.now,
    ...(store instanceof SupabaseStore ? { frameUrls: (id: string, n: number) => signedFrameUrls(store.client, id, n) } : {}),
  };
}

/** For firm routes: deps plus the firm of the current session (unauthorized / forbidden otherwise). */
export async function firmContext() {
  const deps = await marketDeps();
  const userId = await currentFirmUserId();
  return { deps, userId, firm: await requireFirm(deps, userId) };
}
