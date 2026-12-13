import { LogOut, Search } from "lucide-react";
import Link from "next/link";

import { signOutAction } from "@/app/actions/auth";
import { BrandLink } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function AppNav({ email }: { email: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <BrandLink />
          <nav aria-label="Main navigation" className="flex items-center gap-5">
            <Link
              href="/dashboard"
              className="rounded-sm text-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/search"
              className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Search aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Search</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="hidden max-w-56 truncate text-sm text-muted-foreground md:block">
            {email}
          </span>
          <ThemeToggle />
          <form action={signOutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="gap-2"
              aria-label="Log out"
            >
              <LogOut aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </form>
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-1.5 text-xs text-muted-foreground sm:px-6 md:hidden">
        <p className="truncate">Signed in as {email}</p>
      </div>
    </header>
  );
}
