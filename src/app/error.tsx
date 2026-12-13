"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { BrandMark } from "@/components/brand";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void fetch("/api/monitor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: error.message, digest: error.digest }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-8 flex items-center gap-2.5">
        <BrandMark />
        <span className="text-base font-semibold tracking-tight text-foreground">Codexly</span>
      </div>

      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
        <CircleAlert aria-hidden="true" className="size-6 text-primary" />
      </div>
      <p className="mt-6 font-mono text-sm text-muted-foreground">500</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        The page could not load. Try again. If it keeps failing, log out and sign back in.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Try again</Button>
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
