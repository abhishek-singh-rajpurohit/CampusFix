"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { clearAllUserDrafts } from "@/hooks/useIssueDraft";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile, UserRole } from "@/types/campusfix";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  role: UserRole;
  loading: boolean;
  configured: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<UserRole>("student");
  const [loading, setLoading] = useState<boolean>(configured);

  const loadUserDetails = useCallback(async (authUser: User | null) => {
    if (!authUser) {
      setProfile(null);
      setRole("student");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const [{ data: profileData }, { data: roleData }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", authUser.id).maybeSingle(),
    ]);

    if (profileData) {
      setProfile(profileData as Profile);
    }
    const dbRole = roleData?.role;
    if (dbRole === "admin" || dbRole === "staff" || dbRole === "student") {
      setRole(dbRole);
    } else {
      setRole("student");
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      setUser(currentUser);
      await loadUserDetails(currentUser);
    } finally {
      setLoading(false);
    }
  }, [loadUserDetails]);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      return;
    }

    let mounted = true;

    supabase.auth
      .getUser()
      .then(async ({ data: { user: currentUser } }) => {
        if (!mounted) return;
        setUser(currentUser);
        await loadUserDetails(currentUser);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await loadUserDetails(nextUser);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserDetails]);

  const signOut = useCallback(async () => {
    clearAllUserDrafts();
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setRole("student");
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, profile, role, loading, configured, refreshAuth, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
