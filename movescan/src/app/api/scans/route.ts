import { after } from "next/server";
import { z } from "zod";
import { appDeps } from "@/server/deps";
import { createScan, MAX_FRAMES } from "@/server/scans/service";
import { cleanupFrames } from "@/server/scans/jobs";
import { clientIp, country, deviceId, errorResponse, parseBody } from "@/server/http";
import { hashIp } from "@/server/scans/service";

const Body = z.object({
  turnstileToken: z.string().max(4096),
  locale: z.enum(["de", "en"]),
  frameCount: z.number().int().min(1).max(MAX_FRAMES),
});

export async function POST(req: Request) {
  try {
    const body = await parseBody(req, Body);
    const d = appDeps();
    const ip = await clientIp();
    const r = await createScan(
      { ...d, verifyCaptcha: (t) => d.verifyCaptcha(t, ip) },
      {
        turnstileToken: body.turnstileToken,
        deviceId: await deviceId(),
        ipHash: hashIp(ip, d.ipHashSalt),
        locale: body.locale,
        country: (await country()) ?? (process.env.DEFAULT_COUNTRY || null),
        frameCount: body.frameCount,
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
