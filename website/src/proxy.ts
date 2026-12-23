import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { routing } from "./i18n/routing";
import { brand } from "./config/brand";
const intl = createMiddleware({ ...routing, alternateLinks: false });
export function proxy(req: NextRequest) {
  const m = /^\/(ar|en)\/(merchant|ops|welcome)(?:\/|$)/.exec(req.nextUrl.pathname);
  // Only a fast redirect. Every page and API call checks the real session and role on the server.
  if (m && !getSessionCookie(req, { cookiePrefix: brand.scheme })) { const u = new URL(`/${m[1]}/sign-in`, req.url); u.searchParams.set("next", req.nextUrl.pathname); return NextResponse.redirect(u); }
  return intl(req);
}
export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
