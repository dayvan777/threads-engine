import { appDeps } from "@/server/deps";
import { cronAuthorized, processQueue } from "@/server/scans/jobs";

export const maxDuration = 300; // Vercel Hobby limit; leftovers stay queued for the next run

export async function GET(req: Request) {
  const d = appDeps();
  if (!cronAuthorized(req, d.cronSecret)) return new Response("unauthorized", { status: 401 });
  return Response.json(await processQueue({ ...d, verifyCaptcha: async () => true }));
}
