import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { resolveEffectiveMembershipStatus } from "@/lib/permissions/institution";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/report",
  "/my-reports",
  "/notifications",
  "/settings",
  "/explore",
  "/issues",
  "/map",
  "/admin",
  "/staff",
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const { url, anonKey } = getSupabaseConfig();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtected && user) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const role = roleRow?.role ?? "student";
    const membershipStatus = resolveEffectiveMembershipStatus({
      dbMembershipStatus:
        (roleRow as { membership_status?: string } | null)?.membership_status ?? null,
      email: user.email,
      role,
    });

    if (membershipStatus !== "verified") {
      return NextResponse.redirect(new URL("/pending-verification", request.url));
    }

    if ((pathname === "/admin" || pathname.startsWith("/admin/")) && role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (
      (pathname === "/staff" || pathname.startsWith("/staff/")) &&
      role !== "staff" &&
      role !== "admin"
    ) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
