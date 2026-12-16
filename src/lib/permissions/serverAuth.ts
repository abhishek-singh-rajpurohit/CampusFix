import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/campusfix";

export interface AuthenticatedContext {
  userId: string;
  email: string | undefined;
  role: UserRole;
  profile: Profile | null;
}

export async function getCurrentUserWithRole(): Promise<AuthenticatedContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const [{ data: roleRow }, { data: profileRow }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
  ]);

  const role: UserRole =
    roleRow?.role === "admin" || roleRow?.role === "staff" || roleRow?.role === "student"
      ? roleRow.role
      : "student";

  return {
    userId: user.id,
    email: user.email,
    role,
    profile: (profileRow as Profile | null) ?? null,
  };
}
