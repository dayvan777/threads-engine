import { appDeps } from "@/server/deps";
import { recordShare } from "@/server/scans/service";
import { errorResponse } from "@/server/http";

export async function POST(_req: Request, ctx: RouteContext<"/api/scans/[id]/share">) {
  try {
    const { id } = await ctx.params;
    await recordShare(appDeps(), { scanId: id });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
