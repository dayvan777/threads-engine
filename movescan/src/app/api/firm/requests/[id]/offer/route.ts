import { sendOffer } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/firm/requests/[id]/offer">) {
  try {
    const { id } = await ctx.params;
    const { deps, firm } = await firmContext();
    const input: unknown = await req.json().catch(() => null);
    return Response.json(await sendOffer(deps, firm, id, input));
  } catch (e) {
    return errorResponse(e);
  }
}
