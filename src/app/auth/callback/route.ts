import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/products";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));
  const authError = searchParams.get("error_description") ?? searchParams.get("error");

  if (authError) {
    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set("error", authError);
    return NextResponse.redirect(failUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      const failUrl = new URL("/login", origin);
      failUrl.searchParams.set("error", "Supabase client is not configured.");
      return NextResponse.redirect(failUrl);
    }

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }

    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set(
      "error",
      error.message || "Email verification link expired or invalid."
    );
    return NextResponse.redirect(failUrl);
  }

  return NextResponse.redirect(new URL("/login?error=missing_auth_code", origin));
}
