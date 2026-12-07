import { declineRequest } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function POST(_req: Request, ctx: RouteContext<"/api/firm/requests/[id]/decline">) {
  try {
    const { id } = await ctx.params;
    const { deps, firm } = await firmContext();
    return Response.json(await declineRequest(deps, firm, id));
  } catch (e) {
    return errorResponse(e);
  }
}
