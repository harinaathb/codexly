import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { authErrorMessage } from "@/lib/auth-messages";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError = authErrorMessage(params.error);

  return (
    <AuthCard
      title="Log in"
      description="Open your private study vault. Use the email and password for your account."
      footer={
        <>
          New to Codexly?{" "}
          <Link
            href="/signup"
            className="rounded-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm initialError={initialError} />
    </AuthCard>
  );
}
