import { NextResponse, connection } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export async function GET() {
  await connection();

  const config = getSupabaseConfig();
  if (!config) {
    return NextResponse.json(
      {
        connected: false,
        error: "Supabase environment variables are not configured.",
      },
      { status: 500 }
    );
  }

  let projectHost = "";
  try {
    projectHost = new URL(config.url).hostname;
  } catch {
    projectHost = "invalid-url";
  }

  try {
    const authRes = await fetch(`${config.url}/auth/v1/settings`, {
      method: "GET",
      headers: {
        apikey: config.publishableKey,
      },
      cache: "no-store",
    });

    if (!authRes.ok) {
      return NextResponse.json(
        {
          connected: false,
          projectHost,
          authStatus: authRes.status,
          error: "Supabase project rejected publishable credentials.",
        },
        { status: 502 }
      );
    }

    // Check whether public.support_requests exists yet using GET + limit(1) so PostgREST returns JSON error codes.
    // An insert-only RLS table returns 401/42501 on SELECT, proving the table exists and protects PII.
    const client = createSupabasePublicClient();
    let supportTableStatus: "ready" | "insert_only_ready" | "missing" = "missing";
    if (client) {
      const { error, status } = await client
        .from("support_requests")
        .select("id")
        .limit(1);
      if (!error) {
        supportTableStatus = "ready";
      } else if (
        status === 404 ||
        error.code === "PGRST205" ||
        error.code === "42P01"
      ) {
        supportTableStatus = "missing";
      } else {
        supportTableStatus = "insert_only_ready";
      }
    }

    return NextResponse.json({
      connected: true,
      projectHost,
      authReachable: true,
      supportTableStatus,
    });
  } catch (err) {
    return NextResponse.json(
      {
        connected: false,
        projectHost,
        error: err instanceof Error ? err.message : "Network check failed",
      },
      { status: 502 }
    );
  }
}
