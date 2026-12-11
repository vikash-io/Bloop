import { io } from "next/cache";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type UserRole = "customer" | "admin";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedSession {
  user: User;
  profile: UserProfile | null;
}

export async function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  // With cacheComponents + partialPrefetching, cookies() can resolve during runtime
  // prerendering before @supabase/auth-js calls Date.now() inside getUser().
  await io();

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user,
    profile: (profileData as UserProfile | null) ?? null,
  };
}

export async function requireAuthenticatedUser(
  nextPath = "/account"
): Promise<AuthenticatedSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}

export async function requireAdminSession(nextPath = "/admin"): Promise<
  | { authorized: true; session: AuthenticatedSession }
  | { authorized: false; session: AuthenticatedSession }
> {
  const session = await requireAuthenticatedUser(nextPath);
  if (session.profile?.role !== "admin") {
    return { authorized: false, session };
  }
  return { authorized: true, session };
}

export async function verifyAdminApiSession(): Promise<
  | {
      authorized: true;
      session: AuthenticatedSession;
      supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
    }
  | { authorized: false; status: 401 | 403 | 500; error: string }
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      authorized: false,
      status: 500,
      error: "Supabase server client is unavailable.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      authorized: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  const profile = (profileData as UserProfile | null) ?? null;

  if (profileError || profile?.role !== "admin") {
    return {
      authorized: false,
      status: 403,
      error: "Administrator role required.",
    };
  }

  return {
    authorized: true,
    session: { user, profile },
    supabase,
  };
}
