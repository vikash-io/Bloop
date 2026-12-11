import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ProfileUpdatePayload {
  full_name?: unknown;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase client unavailable." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return NextResponse.json(
      { ok: false, error: "Profile not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, profile });
}

export async function PATCH(request: NextRequest) {
  let body: ProfileUpdatePayload;
  try {
    body = (await request.json()) as ProfileUpdatePayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const rawName = typeof body.full_name === "string" ? body.full_name : "";
  const fullName = rawName.replace(/[\u0000-\u001F\u007F]/g, "").trim();

  if (!fullName || fullName.length > 120) {
    return NextResponse.json(
      {
        ok: false,
        error: "Full name must be between 1 and 120 characters.",
      },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase client unavailable." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  // Only update full_name; role is locked by column privileges and Postgres trigger.
  const { data: updatedProfile, error: updateError } = await supabase
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", user.id)
    .select("id, full_name, email, role, created_at, updated_at")
    .single();

  if (updateError || !updatedProfile) {
    return NextResponse.json(
      {
        ok: false,
        error: updateError?.message || "Unable to update profile.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, profile: updatedProfile });
}
