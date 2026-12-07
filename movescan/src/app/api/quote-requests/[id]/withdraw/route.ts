import { withdrawQuoteRequest } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse } from "@/server/http";

/** The customer withdraws a request (edit token): it closes, and its contact data and streets are removed. No body. */
export async function POST(req: Request, ctx: RouteContext<"/api/quote-requests/[id]/withdraw">) {
  try {
    const { id } = await ctx.params;
    return Response.json(await withdrawQuoteRequest(await marketDeps(), { requestId: id, editToken: editTokenFrom(req) }));
  } catch (e) {
    return errorResponse(e);
  }
}
