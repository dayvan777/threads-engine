import { NextResponse } from "next/server";
import { supabaseAuthServer } from "@/server/admin/auth";
import { safeAuthNext } from "@/lib/authRedirect";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const safeNext = safeAuthNext(url.searchParams.get("next"));
  if (code) await (await supabaseAuthServer()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
