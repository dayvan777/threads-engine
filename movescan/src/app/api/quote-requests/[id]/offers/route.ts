import { listOffers } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse } from "@/server/http";

export async function GET(req: Request, ctx: RouteContext<"/api/quote-requests/[id]/offers">) {
  try {
    const { id } = await ctx.params;
    return Response.json(await listOffers(await marketDeps(), { requestId: id, editToken: editTokenFrom(req) }));
  } catch (e) {
    return errorResponse(e);
  }
}
