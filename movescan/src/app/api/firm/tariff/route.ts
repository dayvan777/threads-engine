import { updateTariff } from "@/server/market";
import { firmContext } from "@/server/market/session";
import { errorResponse } from "@/server/http";

export async function GET() {
  try {
    const { firm } = await firmContext();
    return Response.json({ tariff: firm.tariff });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { deps, firm } = await firmContext();
    const input: unknown = await req.json().catch(() => null);
    return Response.json({ tariff: await updateTariff(deps, firm, input) });
  } catch (e) {
    return errorResponse(e);
  }
}
