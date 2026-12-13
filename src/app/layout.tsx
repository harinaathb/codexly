import type { Metadata } from "next";

import { SetupRequired } from "@/components/setup-required";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { readPublicEnv } from "@/lib/env";

import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Codexly",
    template: "%s | Codexly",
  },
  description: "A private study vault for books, links, files, and photos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const env = readPublicEnv();

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
          >
            Skip to content
          </a>
          {env.success ? children : <SetupRequired missing={env.missing} invalid={env.invalid} />}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
