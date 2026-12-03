import "server-only";
import type { z } from "zod";
import { appDeps } from "@/server/deps";
import { clientIp, errorResponse } from "@/server/http";

/** Turnstile-checked, Zod-validated form endpoint. Field errors → 400 {fields}; duplicates are not errors. */
export async function handleForm<S extends z.ZodType>(req: Request, schema: S, save: (v: z.output<S>) => Promise<void>) {
  try {
    const body = (await req.json().catch(() => null)) as { turnstileToken?: unknown } | null;
    if (!body || typeof body !== "object") return Response.json({ error: "invalid" }, { status: 400 });
    const d = appDeps();
    const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
    if (!(await d.verifyCaptcha(token, await clientIp()))) return Response.json({ error: "captcha" }, { status: 403 });
    const r = schema.safeParse(body);
    if (!r.success) {
      return Response.json({ error: "invalid", fields: [...new Set(r.error.issues.map((i) => String(i.path[0])))] }, { status: 400 });
    }
    await save(r.data);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
