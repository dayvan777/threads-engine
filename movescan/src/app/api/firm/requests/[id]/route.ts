import { firmRequestDetail } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/firm/requests/[id]">) {
  try {
    const { id } = await ctx.params;
    const { deps, firm } = await firmContext();
    return Response.json(await firmRequestDetail(deps, firm, id));
  } catch (e) {
    return errorResponse(e);
  }
}
