import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verify your email",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const params = await searchParams;
  const email = typeof params.email === "string" ? params.email : "";

  return (
    <AuthCard
      title="Check your email"
      description="A verification link completes your account setup. Open it in this browser, then log in."
      footer={
        <>
          Already verified?{" "}
          <Link
            href="/login"
            className="rounded-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Log in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <Card className="bg-secondary shadow-none">
          <CardContent className="space-y-2 p-4 text-sm leading-6 text-foreground">
            <p>1. Open the email from Codexly. Check the spam folder if it is not in your inbox.</p>
            <p>2. Click the verification link. It opens the app and confirms your address.</p>
            <p>3. Return to the login page and sign in.</p>
            {email ? (
              <p className="pt-1 text-muted-foreground">
                Link sent to <span className="font-medium text-foreground">{email}</span>.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Need a new link?</h2>
          <ResendVerificationForm defaultEmail={email} />
        </div>
      </div>
    </AuthCard>
  );
}
