import { NextResponse } from "next/server";
import { supabaseAuthServer } from "@/server/admin/auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/de/admin";
  const safeNext = /^\/(de|en)\/admin$/.test(next) ? next : "/de/admin";
  if (code) await (await supabaseAuthServer()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
