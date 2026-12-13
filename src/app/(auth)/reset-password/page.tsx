import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormStatus } from "@/components/form-status";
import { buttonVariants } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Choose a new password",
};

export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AuthCard
      title="Choose a new password"
      description="Use at least 8 characters with one letter and one number. Your reset link expires for safety."
      footer={
        <>
          Need a new link?{" "}
          <Link
            href="/forgot-password"
            className="rounded-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Request another reset
          </Link>
        </>
      }
    >
      {user ? (
        <ResetPasswordForm />
      ) : (
        <div className="space-y-5">
          <FormStatus>
            Your reset link is missing or has expired. Request a new password reset link to
            continue.
          </FormStatus>
          <Link
            href="/forgot-password"
            className={buttonVariants({ size: "lg", className: "w-full" })}
          >
            Request reset link
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
