import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseConfig,
  getSupabaseServiceRoleKey,
} from "@/lib/supabase/env";

/**
 * Cookie-aware Supabase client for Server Components, Server Actions, and Route Handlers.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components cannot mutate cookies directly; safe to ignore here.
        }
      },
    },
  });
}

/**
 * Stateless public Supabase client for unauthenticated inserts/reads in Route Handlers.
 */
export function createSupabasePublicClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  return createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Server-only Supabase client authenticated with the service-role key.
 * Only for trusted server routes (e.g. service_role-only RPCs). Never import in client code.
 */
export function createSupabaseServiceRoleClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error(
      "createSupabaseServiceRoleClient cannot be used in browser contexts."
    );
  }

  const config = getSupabaseConfig();
  const serviceRoleKey = getSupabaseServiceRoleKey();
  if (!config || !serviceRoleKey) {
    return null;
  }

  return createClient(config.url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
