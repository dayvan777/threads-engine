import { appDeps } from "@/server/deps";
import { cleanupFrames, cronAuthorized } from "@/server/scans/jobs";

export const maxDuration = 300;

export async function GET(req: Request) {
  const d = appDeps();
  if (!cronAuthorized(req, d.cronSecret)) return new Response("unauthorized", { status: 401 });
  const deps = { ...d, verifyCaptcha: async () => true };
  return Response.json(await cleanupFrames(deps));
}
