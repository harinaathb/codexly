import { ArrowLeft, ArrowUpRight, FolderOpen, Layers } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { deleteModuleAction, deleteSubjectAction } from "@/app/actions/study";
import { FormStatus } from "@/components/form-status";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteButton } from "@/components/vault/delete-button";
import { ModuleEditForm, ModuleForm } from "@/components/vault/module-form";
import { ShareSubjectForm } from "@/components/vault/share-form";
import { RenameSubjectForm } from "@/components/vault/subject-form";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/study";

const SHARE_STATUS_LABELS = {
  pending: "Waiting for them",
  accepted: "Added to their vault",
  declined: "Ignored",
} as const;

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const subjectResult = await supabase
    .from("subjects")
    .select("id, name")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!subjectResult.data) {
    notFound();
  }

  const subject = subjectResult.data;

  const modulesResult = await supabase
    .from("modules")
    .select("id, module_number, name")
    .eq("subject_id", subject.id)
    .order("module_number", { ascending: true });

  const modules = modulesResult.data ?? [];
  const moduleIds = modules.map((module) => module.id);

  const itemsResult =
    moduleIds.length > 0
      ? await supabase.from("items").select("id, module_id, kind").in("module_id", moduleIds)
      : { data: [], error: null };

  const sharesResult = await supabase
    .from("subject_shares")
    .select("id, recipient_email, status, created_at")
    .eq("subject_id", subject.id)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const items = itemsResult.data ?? [];
  const sentShares = sharesResult.data ?? [];
  const itemsByModule = new Map<string, number>();
  for (const item of items) {
    itemsByModule.set(item.module_id, (itemsByModule.get(item.module_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          All subjects
        </Link>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              Subject
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {subject.name}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {modules.length} {modules.length === 1 ? "module" : "modules"} · {items.length}{" "}
              {items.length === 1 ? "item" : "items"}
            </p>
          </div>
          <DeleteButton
            id={subject.id}
            action={deleteSubjectAction}
            confirmTitle={`Delete "${subject.name}"?`}
            confirmMessage="This deletes the subject with all its modules and files. This cannot be undone."
            label="Delete subject"
            showLabel
            redirectTo="/dashboard"
          />
        </header>
      </div>

      {modulesResult.error ? (
        <FormStatus>Could not load the modules. Refresh the page and try again.</FormStatus>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="modules-heading" className="space-y-4 lg:col-span-2">
          <div>
            <h2 id="modules-heading" className="text-xl font-semibold text-foreground">
              Modules
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Modules stay in number order. Each one opens to books, links, files, and photos.
            </p>
          </div>

          {modules.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No modules yet"
              description="Add the first module to this subject. Use the same numbers you see in your course."
            />
          ) : (
            <ul className="space-y-4">
              {modules.map((module) => {
                const itemCount = itemsByModule.get(module.id) ?? 0;
                return (
                  <li key={module.id}>
                    <Card>
                      <CardContent className="space-y-4 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <Link
                            href={`/dashboard/subjects/${subject.id}/modules/${module.id}`}
                            className="group flex min-w-0 flex-1 items-start gap-4 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span
                              aria-hidden="true"
                              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary font-mono text-sm font-semibold text-foreground"
                            >
                              {String(module.module_number).padStart(2, "0")}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-base font-semibold text-foreground">
                                {module.name}
                              </span>
                              <span className="mt-1 block text-sm text-muted-foreground">
                                {itemCount} {itemCount === 1 ? "item" : "items"}
                              </span>
                            </span>
                          </Link>
                          <div className="flex shrink-0 items-center gap-1">
                            <Link
                              href={`/dashboard/subjects/${subject.id}/modules/${module.id}`}
                              aria-label={`Open module ${module.module_number}: ${module.name}`}
                              className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <ArrowUpRight aria-hidden="true" className="size-4" />
                            </Link>
                            <DeleteButton
                              id={module.id}
                              action={deleteModuleAction}
                              confirmTitle={`Delete module ${module.module_number}?`}
                              confirmMessage={`This deletes "${module.name}" and all its items and files. This cannot be undone.`}
                              label={`Delete module ${module.module_number}`}
                            />
                          </div>
                        </div>

                        <details className="group border-t border-border pt-3">
                          <summary className="cursor-pointer list-none text-sm text-muted-foreground transition-colors hover:text-foreground">
                            Edit module
                          </summary>
                          <div className="pt-3">
                            <ModuleEditForm
                              id={module.id}
                              defaultNumber={module.module_number}
                              defaultName={module.name}
                            />
                          </div>
                        </details>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Add a module</CardTitle>
              <CardDescription className="leading-6">
                Number and name the module. Numbers must be unique in this subject.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ModuleForm subjectId={subject.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Send this subject</CardTitle>
              <CardDescription className="leading-6">
                Send one copy of this subject, with its modules and items, to another Codexly user.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ShareSubjectForm subjectId={subject.id} />

              {sentShares.length > 0 ? (
                <div className="mt-5 border-t border-border pt-4">
                  <h3 className="text-sm font-medium text-foreground">Sent copies</h3>
                  <ul className="mt-3 space-y-2">
                    {sentShares.map((share) => (
                      <li key={share.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm text-muted-foreground">
                          {share.recipient_email}
                        </span>
                        <span className="shrink-0 rounded-md bg-secondary px-2 py-1 text-xs text-foreground">
                          {SHARE_STATUS_LABELS[share.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subject settings</CardTitle>
              <CardDescription className="leading-6">
                Rename the subject. Its modules and files stay in place.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RenameSubjectForm id={subject.id} defaultName={subject.name} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-lg bg-primary/10"
              >
                <FolderOpen className="size-5 text-primary" />
              </span>
              <CardTitle>Storage is private</CardTitle>
              <CardDescription className="leading-6">
                Uploaded files live in a private bucket. Codexly makes a short-lived signed link
                only when you open or download a file.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}
