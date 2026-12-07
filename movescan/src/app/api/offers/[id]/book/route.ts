import { z } from "zod";
import { bookOffer } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse, parseBody } from "@/server/http";

/** `totalCents` is the price the customer was shown; a different price on the offer is a 409. */
const Body = z.object({ moveDate: z.string().max(10), totalCents: z.number().int().min(0).max(100_000_000) });

export async function POST(req: Request, ctx: RouteContext<"/api/offers/[id]/book">) {
  try {
    const { id } = await ctx.params;
    const editToken = editTokenFrom(req);
    const { moveDate, totalCents } = await parseBody(req, Body);
    return Response.json(await bookOffer(await marketDeps(), { offerId: id, editToken, moveDate, totalCents }));
  } catch (e) {
    return errorResponse(e);
  }
}
