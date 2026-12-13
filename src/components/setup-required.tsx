import { CircleAlert, Terminal } from "lucide-react";

import { BrandMark } from "@/components/brand";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SetupRequired({ missing, invalid }: { missing: string[]; invalid: string[] }) {
  const problems = [...missing, ...invalid];

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16 sm:px-6">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex items-center gap-2.5">
          <BrandMark />
          <span className="text-base font-semibold tracking-tight text-foreground">Codexly</span>
        </div>

        <Card>
          <CardHeader className="gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10">
              <Terminal aria-hidden="true" className="size-5 text-primary" />
            </div>
            <CardTitle className="text-2xl">Setup required</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">
              Codexly needs Supabase connection values before it can start. No data was changed.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-lg border border-primary/40 bg-primary/10 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                <CircleAlert aria-hidden="true" className="size-4 text-primary" />
                {problems.length === 1
                  ? "1 environment variable needs attention"
                  : `${problems.length} environment variables need attention`}
              </p>
              <ul className="mt-3 space-y-1.5">
                {problems.map((name) => (
                  <li key={name}>
                    <code className="rounded bg-background px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {name}
                    </code>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {missing.includes(name) ? "missing" : "invalid value"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <ol className="space-y-3 text-sm leading-6 text-foreground">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-primary font-mono text-xs font-semibold text-primary-foreground"
                >
                  1
                </span>
                <span>
                  Open the Supabase dashboard, then go to Project Settings and the API section.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-primary font-mono text-xs font-semibold text-primary-foreground"
                >
                  2
                </span>
                <span>Copy the Project URL and the publishable (anon) key.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-primary font-mono text-xs font-semibold text-primary-foreground"
                >
                  3
                </span>
                <span>
                  Open{" "}
                  <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                    .env.example
                  </code>
                  , copy it to{" "}
                  <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                    .env.local
                  </code>
                  , then paste both values.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-primary font-mono text-xs font-semibold text-primary-foreground"
                >
                  4
                </span>
                <span>Restart the development server and reload this page.</span>
              </li>
            </ol>

            <p className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
              Only the public URL and anon key belong in the browser. Keep the service role key on
              the server, never commit <code className="font-mono">.env.local</code>, and never
              rename the service role key with a NEXT_PUBLIC_ prefix.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
