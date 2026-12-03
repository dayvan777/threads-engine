import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, detectLocale, isLocale } from "@/lib/i18n";

/** Adds the locale prefix (`/de`, `/en`) to every page path that lacks one. */
export function proxy(req: NextRequest) {
  const first = req.nextUrl.pathname.split("/")[1];
  if (isLocale(first)) return NextResponse.next();
  const locale = detectLocale(req.headers.get("accept-language"), req.cookies.get(LOCALE_COOKIE)?.value);
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${req.nextUrl.pathname === "/" ? "" : req.nextUrl.pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|s/|_next|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};
