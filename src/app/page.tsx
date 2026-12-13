import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/env";

export default function HomePage() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  redirect("/dashboard");
}
