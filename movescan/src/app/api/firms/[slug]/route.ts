import { marketDeps } from "@/server/market/session";
import { ServiceError } from "@/server/scans/service";
import { errorResponse } from "@/server/http";

/** Public: just enough for the customer-link landing page. Only approved firms have one. */
export async function GET(_req: Request, ctx: RouteContext<"/api/firms/[slug]">) {
  try {
    const { slug } = await ctx.params;
    if (!/^[a-z0-9-]{3,40}$/.test(slug)) throw new ServiceError("not_found");
    const firm = await (await marketDeps()).store.getFirmBySlug(slug);
    if (!firm?.approvedAt) throw new ServiceError("not_found");
    return Response.json({ name: firm.name, city: firm.city });
  } catch (e) {
    return errorResponse(e);
  }
}
