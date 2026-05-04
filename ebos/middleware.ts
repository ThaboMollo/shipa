import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const PLATFORM_DOMAIN = process.env.PLATFORM_DOMAIN ?? "ebos.co.za";

function getSubdomain(hostname: string): string | null {
  // Remove port if present
  const host = hostname.split(":")[0] ?? hostname;

  // No tenant subdomains on local dev or platform hosting URLs
  if (
    host === "localhost" ||
    host.includes("vercel.app") ||
    host.includes("railway.app")
  )
    return null;

  // Must end with .ebos.co.za
  if (!host.endsWith(`.${PLATFORM_DOMAIN}`)) return null;

  const subdomain = host.slice(0, -(`.${PLATFORM_DOMAIN}`.length));
  // Exclude www
  return subdomain && subdomain !== "www" ? subdomain : null;
}

function isOnMainDomain(hostname: string): boolean {
  const host = hostname.split(":")[0] ?? hostname;
  return (
    host === PLATFORM_DOMAIN ||
    host === `www.${PLATFORM_DOMAIN}` ||
    host === "localhost" ||
    host.includes("vercel.app") ||
    host.includes("railway.app")
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hostname = req.headers.get("host") ?? "localhost";

  // Pass through Next.js internals, static assets, and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Read JWT token (edge-compatible — no DB calls)
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
  });

  const tenantSlug = getSubdomain(hostname);
  const onMainDomain = isOnMainDomain(hostname);

  // ── Platform admin routes ──────────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    // Admin routes are only served on the main domain
    if (!onMainDomain) {
      return NextResponse.redirect(
        new URL(`https://${PLATFORM_DOMAIN}/admin`, req.url),
      );
    }
    // Login page is public
    if (pathname === "/admin/login") return NextResponse.next();
    // All other admin routes require PLATFORM_ADMIN
    if (!token || token.role !== "PLATFORM_ADMIN") {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  }

  // ── Tenant routes ──────────────────────────────────────────────────────
  if (tenantSlug) {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-tenant-slug", tenantSlug);

    // Dashboard requires auth
    if (
      pathname.startsWith(`/${tenantSlug}/dashboard`) ||
      pathname === "/"
    ) {
      if (!token) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
    }

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
