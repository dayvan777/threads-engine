import { createQuoteRequest } from "@/server/market";
import { marketDeps } from "@/server/market/session";
import { editTokenFrom, errorResponse } from "@/server/http";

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
