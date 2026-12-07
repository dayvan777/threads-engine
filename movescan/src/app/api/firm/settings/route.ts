import { updateFirmSettings } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function PUT(req: Request) {
  try {
    const { deps, firm } = await firmContext();
    const input: unknown = await req.json().catch(() => null);
    return Response.json(await updateFirmSettings(deps, firm, input));
  } catch (e) {
    return errorResponse(e);
  }
}
