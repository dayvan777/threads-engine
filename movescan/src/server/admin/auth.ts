import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { appDeps, isDemoMode } from "@/server/deps";
import { checkAdmin } from "./stats";

export async function supabaseAuthServer() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* called from a Server Component: the proxy/route refreshes cookies instead */
        }
      },
    },
  });
}

export async function sessionUserId(): Promise<string | null> {
  if (isDemoMode()) return "demo-admin";
  const { data } = await (await supabaseAuthServer()).auth.getUser();
  return data.user?.id ?? null;
}

/** The store admin checks run against; in demo mode the demo session is an admin. */
export function adminStore() {
  const store = appDeps().store;
  if (isDemoMode() && "admins" in store && store.admins instanceof Set) store.admins.add("demo-admin");
  return store;
}

/** For admin pages: redirects to login without a session, 404s for non-admins. */
export async function requireAdmin(locale: string) {
  await connection();
  const store = adminStore();
  const r = await checkAdmin(sessionUserId, store);
  if (r.kind === "login") redirect(`/${locale}/admin/login`);
  if (r.kind === "not_found") notFound();
  return { userId: r.userId };
}
