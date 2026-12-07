import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { firmInbox } from "./firmRequests";
import { currentFirmUserId, marketDeps } from "./session";

/**
 * Guard for the /firma pages (shared by layout and page within one render):
 * no session → login, signed in without a firm → onboarding. Demo mode is signed in as Umzüge Nord.
 */
export const firmPage = cache(async (locale: string) => {
  await connection();
  const deps = await marketDeps();
  const userId = await currentFirmUserId();
  if (!userId) redirect(`/${locale}/firma/login`);
  const firm = await deps.store.getFirmByOwner(userId);
  if (!firm) redirect(`/${locale}/firma/start`);
  return { deps, firm, userId, now: deps.now() };
});

/** The firm's inbox, read once per render: the layout's tab count and the dashboard's list share it. */
export const firmPageInbox = cache(async (locale: string) => {
  const { deps, firm } = await firmPage(locale);
  return firmInbox(deps, firm, {});
});

/** For login/onboarding: who is signed in and whether they already have a firm. */
export async function firmAccount() {
  await connection();
  const deps = await marketDeps();
  const userId = await currentFirmUserId();
  const firm = userId ? await deps.store.getFirmByOwner(userId) : null;
  return { userId, firm };
}
