"use client";

import { CircleAlert } from "lucide-react";

import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";

import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center text-foreground">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
              <CircleAlert aria-hidden="true" className="size-6 text-primary" />
            </div>
            <p className="mt-6 font-mono text-sm text-muted-foreground">500</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
              Application error
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Something went wrong while loading Codexly. Try reloading the view.
            </p>
            <Button className="mt-8" onClick={() => reset()}>
              Try again
            </Button>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
