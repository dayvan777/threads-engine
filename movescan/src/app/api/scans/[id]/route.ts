import { z } from "zod";
import { appDeps } from "@/server/deps";
import { getOwnScan, setNotifyEmail, updateInventory } from "@/server/scans/service";
import { editTokenFrom, errorResponse, parseBody } from "@/server/http";

export async function GET(req: Request, ctx: RouteContext<"/api/scans/[id]">) {
  try {
    const { id } = await ctx.params;
    return Response.json(await getOwnScan(appDeps(), { scanId: id, editToken: editTokenFrom(req) }));
  } catch (e) {
    return errorResponse(e);
  }
}

const Patch = z.union([
  z.object({ items: z.array(z.unknown()).max(300) }),
  z.object({ notifyEmail: z.string().max(254) }),
]);

export async function PATCH(req: Request, ctx: RouteContext<"/api/scans/[id]">) {
  try {
    const { id } = await ctx.params;
    const editToken = editTokenFrom(req);
    const body = await parseBody(req, Patch);
    const d = appDeps();
    if ("items" in body) return Response.json(await updateInventory(d, { scanId: id, editToken, items: body.items }));
    await setNotifyEmail(d, { scanId: id, editToken, email: body.notifyEmail });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
