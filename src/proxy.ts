import { NextResponse } from "next/server";
import { auth } from "@/auth";

const PUBLIC_PAGE_PATHS = ["/login", "/register"];
const PUBLIC_API_PATHS = ["/api/auth", "/api/register", "/api/cron"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublicPage = PUBLIC_PAGE_PATHS.some((path) =>
    pathname.startsWith(path),
  );
  const isApiRoute = pathname.startsWith("/api");
  const isPublicApiRoute = PUBLIC_API_PATHS.some((path) =>
    pathname.startsWith(path),
  );

  if (!req.auth && isApiRoute && !isPublicApiRoute) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!req.auth && !isApiRoute && !isPublicPage) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (req.auth && isPublicPage) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
