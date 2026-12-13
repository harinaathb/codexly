import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { readPublicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";

export async function createClient() {
  const check = readPublicEnv();

  if (!check.success) {
    throw new Error("Supabase is not configured. Add the required values to .env.local.");
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    check.env.NEXT_PUBLIC_SUPABASE_URL,
    check.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components cannot write cookies. Middleware refreshes the session.
          }
        },
      },
    },
  );
}
