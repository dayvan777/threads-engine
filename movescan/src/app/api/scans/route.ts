import { after } from "next/server";
import { appDeps } from "@/server/deps";
import { createScan } from "@/server/scans/service";
import { CreateScanBodySchema as Body } from "@/server/scans/frameRooms";
import { cleanupFrames } from "@/server/scans/jobs";
import { clientIp, country, deviceId, errorResponse, parseBody } from "@/server/http";
import { hashIp } from "@/server/scans/service";
import { ensureDemoFirms } from "@/server/market";
import { isDemoMode } from "@/server/deps";


export async function POST(req: Request) {
  try {
    const body = await parseBody(req, Body);
    const d = appDeps();
    const ip = await clientIp();
    if (body.firmSlug && isDemoMode()) await ensureDemoFirms(d.store);
    const r = await createScan(
      { ...d, verifyCaptcha: (t) => d.verifyCaptcha(t, ip) },
      {
        turnstileToken: body.turnstileToken,
        deviceId: await deviceId(),
        ipHash: hashIp(ip, d.ipHashSalt),
        locale: body.locale,
        country: (await country()) ?? (process.env.DEFAULT_COUNTRY || null),
        frameCount: body.frameCount,
        ...(body.frameRooms ? { frameRooms: body.frameRooms } : {}),
        ...(body.firmSlug ? { firmSlug: body.firmSlug } : {}),
      },
    );
    // The free Vercel plan runs crons once a day; sweeping expired frames on every new scan keeps
    // the "deleted after 24 h" promise close without an hourly cron. Runs after the response.
    after(() => cleanupFrames({ ...d, verifyCaptcha: async () => true }, 20).catch(console.error));
    return Response.json(r, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
