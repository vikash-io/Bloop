"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { UserProfile } from "@/lib/auth/server";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserAndProfile = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    const {
      data: { user: verifiedUser },
    } = await supabase.auth.getUser();

    if (!verifiedUser) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    setUser(verifiedUser);
    const { data: profileData } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at, updated_at")
      .eq("id", verifiedUser.id)
      .maybeSingle();

    setProfile((profileData as UserProfile | null) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const initialTimer = setTimeout(() => {
      void loadUserAndProfile();
    }, 0);

    if (!supabase) {
      return () => clearTimeout(initialTimer);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      void loadUserAndProfile();
    });

    return () => {
      clearTimeout(initialTimer);
      subscription.unsubscribe();
    };
  }, [loadUserAndProfile]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshAuth: loadUserAndProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
