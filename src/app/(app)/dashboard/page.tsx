import { FolderTree, HardDrive, Inbox, Layers, Library } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { deleteSubjectAction } from "@/app/actions/study";
import { FormStatus } from "@/components/form-status";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteButton } from "@/components/vault/delete-button";
import { SearchForm } from "@/components/vault/search-form";
import { ShareInboxItem } from "@/components/vault/share-inbox";
import { SubjectForm } from "@/components/vault/subject-form";
import { readUploadLimits } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatBytes } from "@/lib/validation/uploads";
import { cn } from "@/lib/utils";

function dashboardNotice(verified?: string, notice?: string): string | null {
  if (verified === "1") {
    return "Your email is verified. Welcome to your private Codexly vault.";
  }
  if (notice === "password-updated") {
    return "Your password has been updated.";
  }
  return null;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const statusMessage = dashboardNotice(params.verified, params.notice);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const recipientEmail = user.email?.toLowerCase() ?? "";

  const [subjectsResult, modulesResult, itemsResult, sharesResult] = await Promise.all([
    supabase.from("subjects").select("id, name, created_at").order("name", { ascending: true }),
    supabase.from("modules").select("id, subject_id"),
    supabase.from("items").select("id, module_id, kind, size_bytes"),
    recipientEmail
      ? supabase
          .from("subject_shares")
          .select("id, subject_name, created_at")
          .eq("recipient_email", recipientEmail)
          .eq("status", "pending")
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  const loadFailed = Boolean(subjectsResult.error || modulesResult.error || itemsResult.error);
  const subjects = subjectsResult.data ?? [];
  const modules = modulesResult.data ?? [];
  const items = itemsResult.data ?? [];
  const sharedSubjects = sharesResult.data ?? [];

  const modulesBySubject = new Map<string, number>();
  for (const moduleRow of modules) {
    modulesBySubject.set(
      moduleRow.subject_id,
      (modulesBySubject.get(moduleRow.subject_id) ?? 0) + 1,
    );
  }

  const itemsByModule = new Map<string, number>();
  for (const item of items) {
    itemsByModule.set(item.module_id, (itemsByModule.get(item.module_id) ?? 0) + 1);
  }

  const usedBytes = items.reduce((total, item) => total + (item.size_bytes ?? 0), 0);
  const limits = readUploadLimits();

  const stats = [
    { label: "Subjects", value: String(subjects.length), icon: Library },
    { label: "Modules", value: String(modules.length), icon: Layers },
    { label: "Items", value: String(items.length), icon: FolderTree },
    {
      label: "Storage used",
      value: `${formatBytes(usedBytes)} of ${limits.quotaMb} MB`,
      icon: HardDrive,
    },
  ] as const;

  return (
    <div className="space-y-10">
      {statusMessage ? <FormStatus tone="success">{statusMessage}</FormStatus> : null}

      <header className="max-w-2xl">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-primary" />
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
            Dashboard
          </p>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Your study vault
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
          One private place for books, links, files, and photos. Start with a subject, then add
          modules and their material.
        </p>
      </header>

      <section aria-label="Vault totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10"
                >
                  <Icon className="size-5 text-primary" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1 truncate text-lg font-semibold text-foreground">
                    {stat.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {sharedSubjects.length > 0 ? (
        <Card>
          <CardHeader className="gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-primary/10"
            >
              <Inbox className="size-5 text-primary" />
            </span>
            <div>
              <CardTitle>Shared with you</CardTitle>
              <CardDescription className="mt-1 leading-6">
                Another user sent you subjects. Add a copy to your vault, or ignore it.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {sharedSubjects.map((share) => (
                <ShareInboxItem
                  key={share.id}
                  id={share.id}
                  subjectName={share.subject_name}
                  createdAt={share.created_at}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Search your vault</CardTitle>
          <CardDescription className="leading-6">
            Find subjects, modules, item titles, link summaries, and text inside your PDF and text
            files.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SearchForm />
        </CardContent>
      </Card>

      {loadFailed ? (
        <FormStatus>
          Some vault data could not be loaded. Refresh the page and try again.
        </FormStatus>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="subjects-heading" className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="subjects-heading" className="text-xl font-semibold text-foreground">
                Subjects
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Each subject holds numbered modules, and each module holds four shelves.
              </p>
            </div>
            <Link
              href="#new-subject"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}
            >
              New subject
            </Link>
          </div>

          {subjects.length === 0 ? (
            <EmptyState
              icon={Library}
              title="No subjects yet"
              description="Create your first subject, such as Mathematics or Biology, to start organizing material."
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {subjects.map((subject) => {
                const moduleCount = modulesBySubject.get(subject.id) ?? 0;
                const itemCount = modules
                  .filter((moduleRow) => moduleRow.subject_id === subject.id)
                  .reduce((total, moduleRow) => total + (itemsByModule.get(moduleRow.id) ?? 0), 0);

                return (
                  <li key={subject.id} className="relative">
                    <Link
                      href={`/dashboard/subjects/${subject.id}`}
                      className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 pr-14 text-card-foreground shadow-sm transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <h3 className="text-base font-semibold text-foreground">{subject.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {moduleCount} {moduleCount === 1 ? "module" : "modules"} · {itemCount}{" "}
                        {itemCount === 1 ? "item" : "items"}
                      </p>
                    </Link>
                    <div className="absolute right-2 top-2">
                      <DeleteButton
                        id={subject.id}
                        action={deleteSubjectAction}
                        confirmTitle={`Delete "${subject.name}"?`}
                        confirmMessage="This deletes the subject with all its modules and files. This cannot be undone."
                        label={`Delete ${subject.name}`}
                        redirectTo="/dashboard"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Card id="new-subject" className="h-fit scroll-mt-24">
          <CardHeader>
            <CardTitle>Create a subject</CardTitle>
            <CardDescription className="leading-6">
              A subject groups modules for one field of study.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SubjectForm />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Private by default</CardTitle>
          <CardDescription className="leading-6">
            Row Level Security limits every query to your own rows. Files live in a private storage
            bucket and open only through short-lived signed links.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/dashboard#subjects-heading"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            Back to subjects
          </Link>
          <a href="/api/export" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Export vault index
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
