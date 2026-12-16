import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

/**
 * Server-only privileged client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this file in client components.
 */
export function createAdminSupabaseClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured() || !serviceKey || serviceKey.includes("your-supabase")) {
    return null;
  }
  const { url } = getSupabaseConfig();
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
