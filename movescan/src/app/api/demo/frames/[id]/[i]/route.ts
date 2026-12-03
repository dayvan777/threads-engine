import { isDemoMode } from "@/server/deps";
import { demoFrames } from "@/server/demo";

const MAX_BYTES = 2 * 1024 * 1024;

export async function PUT(req: Request, ctx: RouteContext<"/api/demo/frames/[id]/[i]">) {
  if (!isDemoMode()) return new Response(null, { status: 404 });
  const { id, i } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^\d{1,2}$/.test(i)) return new Response(null, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length === 0 || buf.length > MAX_BYTES) return new Response(null, { status: 413 });
  demoFrames.set(`${id}/${i}`, buf);
  return new Response(null, { status: 200 });
}
