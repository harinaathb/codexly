import { createBrowserClient } from "@supabase/ssr";

import { readPublicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";

export function createClient() {
  const check = readPublicEnv();

  if (!check.success) {
    throw new Error("Supabase is not configured. Add the required values to .env.local.");
  }

  return createBrowserClient<Database>(
    check.env.NEXT_PUBLIC_SUPABASE_URL,
    check.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
