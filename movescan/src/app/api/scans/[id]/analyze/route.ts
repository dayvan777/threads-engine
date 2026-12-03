import { appDeps } from "@/server/deps";
import { analyzeScan } from "@/server/scans/service";
import { editTokenFrom, errorResponse } from "@/server/http";

export const maxDuration = 300;

export async function POST(req: Request, ctx: RouteContext<"/api/scans/[id]/analyze">) {
  try {
    const { id } = await ctx.params;
    const d = appDeps();
    const r = await analyzeScan({ ...d, verifyCaptcha: async () => true }, { scanId: id, editToken: editTokenFrom(req) });
    return Response.json(r);
  } catch (e) {
    return errorResponse(e);
  }
}
