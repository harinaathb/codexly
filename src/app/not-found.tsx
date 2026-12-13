import { Compass } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-8 flex items-center gap-2.5">
        <BrandMark />
        <span className="text-base font-semibold tracking-tight text-foreground">Codexly</span>
      </div>

      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
        <Compass aria-hidden="true" className="size-6 text-primary" />
      </div>
      <p className="mt-6 font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Page not found</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        This page does not exist, or it moved. Return to your dashboard to keep studying.
      </p>
      <Link href="/dashboard" className={buttonVariants({ className: "mt-8" })}>
        Go to dashboard
      </Link>
    </main>
  );
}
