import { z } from "zod";
import { bookOffer } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse, parseBody } from "@/server/http";

const Body = z.object({ moveDate: z.string().max(10) });

export async function POST(req: Request, ctx: RouteContext<"/api/offers/[id]/book">) {
  try {
    const { id } = await ctx.params;
    const editToken = editTokenFrom(req);
    const { moveDate } = await parseBody(req, Body);
    return Response.json(await bookOffer(await marketDeps(), { offerId: id, editToken, moveDate }));
  } catch (e) {
    return errorResponse(e);
  }
}
