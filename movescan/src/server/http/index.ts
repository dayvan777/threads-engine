import "server-only";
import { cookies, headers } from "next/headers";
import type { z } from "zod";
import { ServiceError, hashIp, type ServiceErrorCode } from "@/server/scans/service";

export const DEVICE_COOKIE = "msd";

const STATUS: Record<ServiceErrorCode, number> = {
  invalid: 400, captcha: 403, unauthorized: 401, forbidden: 403, not_found: 404, conflict: 409, device_limit: 429, ip_limit: 429,
};

export function errorResponse(e: unknown): Response {
  if (e instanceof ServiceError) return Response.json({ error: e.code }, { status: STATUS[e.code] });
  console.error(e);
  return Response.json({ error: "server" }, { status: 500 });
}

export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  const body = await req.json().catch(() => null);
  const r = schema.safeParse(body);
  if (!r.success) throw new ServiceError("invalid");
  return r.data;
}

/** Device id from httpOnly cookie; created (1 year) when missing. */
export async function deviceId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(DEVICE_COOKIE)?.value;
  if (existing && /^[A-Za-z0-9_-]{16,64}$/.test(existing)) return existing;
  const id = crypto.randomUUID().replaceAll("-", "");
  jar.set(DEVICE_COOKIE, id, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  return id;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
}

export async function ipHash(salt: string) {
  return hashIp(await clientIp(), salt);
}

/** ISO country from the edge (Vercel); null locally. */
export async function country(): Promise<string | null> {
  const c = (await headers()).get("x-vercel-ip-country");
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

export function editTokenFrom(req: Request): string {
  const auth = req.headers.get("authorization") ?? "";
  const t = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!t) throw new ServiceError("unauthorized");
  return t;
}
