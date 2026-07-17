// lib/supabase/client.ts
// ─────────────────────────────────────────────────────────────────────────────
// Browser-safe Supabase client using the public ANON key.
// Only exposes data permitted by the Row Level Security policy
// ("Allow public read access" on the alerts table).
// ─────────────────────────────────────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";

export function createBrowserSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(supabaseUrl, supabaseAnonKey);
}
