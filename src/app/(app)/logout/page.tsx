import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Log out",
};

export default async function LogoutPage() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader className="gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <LogOut aria-hidden="true" className="size-5 text-primary" />
          </div>
          <CardTitle className="text-2xl">Log out of Codexly</CardTitle>
          <CardDescription className="leading-6">
            {user?.email
              ? `You are signed in as ${user.email}. End this session on this browser.`
              : "End your current session on this browser."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <form action={signOutAction} className="flex-1">
            <Button type="submit" size="lg" className="w-full gap-2">
              <LogOut aria-hidden="true" />
              Log out
            </Button>
          </form>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", size: "lg", className: "flex-1" })}
          >
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
