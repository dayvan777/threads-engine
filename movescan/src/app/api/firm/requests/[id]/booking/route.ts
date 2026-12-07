import { respondToBooking } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

/** The booked firm confirms or cancels a booking request: body { action: "confirm" | "cancel" }. Firm session required. */
export async function POST(req: Request, ctx: RouteContext<"/api/firm/requests/[id]/booking">) {
  try {
    const { id } = await ctx.params;
    const { deps, firm } = await firmContext();
    const input: unknown = await req.json().catch(() => null);
    return Response.json(await respondToBooking(deps, firm, id, input));
  } catch (e) {
    return errorResponse(e);
  }
}
