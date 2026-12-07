import { createQuoteRequest, latestQuoteRequest } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse } from "@/server/http";

/** The scan's newest Festpreis request (edit token), so a device that lost its record can pick it up again. */
export async function GET(req: Request, ctx: RouteContext<"/api/scans/[id]/quote-requests">) {
  try {
    const { id } = await ctx.params;
    return Response.json(await latestQuoteRequest(await marketDeps(), { scanId: id, editToken: editTokenFrom(req) }));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request, ctx: RouteContext<"/api/scans/[id]/quote-requests">) {
  try {
    const { id } = await ctx.params;
    const editToken = editTokenFrom(req);
    const input: unknown = await req.json().catch(() => null);
    return Response.json(await createQuoteRequest(await marketDeps(), { scanId: id, editToken, input }), { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
