import { onboardFirm } from "@/server/market";
import { currentFirmUserId, marketDeps } from "@/server/market/session";
import { errorResponse } from "@/server/http";
import { ServiceError } from "@/server/scans/service";

export async function POST(req: Request) {
  try {
    const userId = await currentFirmUserId();
    if (!userId) throw new ServiceError("unauthorized");
    const input: unknown = await req.json().catch(() => null);
    const f = await onboardFirm(await marketDeps(), userId, input);
    return Response.json({ slug: f.slug, name: f.name, city: f.city, depotPlz: f.depotPlz, serviceRadiusKm: f.serviceRadiusKm, autoSend: f.autoSend, tariff: f.tariff }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
