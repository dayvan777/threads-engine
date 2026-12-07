import { firmInbox, type InboxFilter } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function GET(req: Request) {
  try {
    const { deps, firm } = await firmContext();
    const status = new URL(req.url).searchParams.get("status");
    return Response.json(await firmInbox(deps, firm, status ? { status: status as InboxFilter } : {}));
  } catch (e) {
    return errorResponse(e);
  }
}
