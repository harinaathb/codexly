import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Images,
  Layers,
  Library,
  Link2,
  Search,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { FormStatus } from "@/components/form-status";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchForm } from "@/components/vault/search-form";
import { SEARCH_RESULT_LIMIT, sanitizeLikePattern, searchQuerySchema, snippet } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { ITEM_KIND_LABELS } from "@/lib/validation/study";

const KIND_ICONS = {
  book: BookOpen,
  link: Link2,
  file: FileText,
  photo: Images,
} as const;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const rawQuery = typeof params.q === "string" ? params.q : "";
  const parsed = rawQuery.trim().length > 0 ? searchQuerySchema.safeParse(rawQuery) : null;
  const query = parsed?.success ? parsed.data : "";
  const queryError =
    parsed && !parsed.success
      ? (parsed.error.issues[0]?.message ?? "Check the search text.")
      : null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const like = `%${sanitizeLikePattern(query)}%`;

  const [itemsResult, subjectsResult, modulesResult] = query
    ? await Promise.all([
        supabase
          .from("items")
          .select("id, module_id, kind, title, description, url, created_at")
          .textSearch("search_vector", query, { type: "websearch", config: "english" })
          .order("created_at", { ascending: false })
          .limit(SEARCH_RESULT_LIMIT),
        supabase
          .from("subjects")
          .select("id, name")
          .ilike("name", like)
          .order("name", { ascending: true })
          .limit(20),
        supabase
          .from("modules")
          .select("id, subject_id, module_number, name")
          .ilike("name", like)
          .order("module_number", { ascending: true })
          .limit(20),
      ])
    : [
        { data: [], error: null },
        { data: [], error: null },
        { data: [], error: null },
      ];

  const items = itemsResult.data ?? [];
  const matchedSubjects = subjectsResult.data ?? [];
  const matchedModules = modulesResult.data ?? [];
  const loadFailed = Boolean(itemsResult.error || subjectsResult.error || modulesResult.error);

  const moduleIds = Array.from(
    new Set([
      ...items.map((item) => item.module_id),
      ...matchedModules.map((moduleRow) => moduleRow.id),
    ]),
  );
  const moduleRows =
    moduleIds.length > 0
      ? ((
          await supabase
            .from("modules")
            .select("id, subject_id, module_number, name")
            .in("id", moduleIds)
        ).data ?? [])
      : [];

  const subjectIds = Array.from(new Set(moduleRows.map((moduleRow) => moduleRow.subject_id)));
  const subjectRows =
    subjectIds.length > 0
      ? ((await supabase.from("subjects").select("id, name").in("id", subjectIds)).data ?? [])
      : [];

  const moduleById = new Map(moduleRows.map((moduleRow) => [moduleRow.id, moduleRow]));
  const subjectById = new Map(subjectRows.map((subject) => [subject.id, subject]));

  function moduleLabel(moduleId: string): string {
    const moduleRow = moduleById.get(moduleId);
    if (!moduleRow) {
      return "Module";
    }
    const subject = subjectById.get(moduleRow.subject_id);
    return subject
      ? `${subject.name} · Module ${moduleRow.module_number}`
      : `Module ${moduleRow.module_number}`;
  }

  function moduleHref(moduleId: string): string {
    const moduleRow = moduleById.get(moduleId);
    return moduleRow
      ? `/dashboard/subjects/${moduleRow.subject_id}/modules/${moduleRow.id}`
      : "/dashboard";
  }

  const totalResults = matchedSubjects.length + matchedModules.length + items.length;

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          Search
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Find anything in your vault
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Search covers subject and module names, item titles, link summaries, and text taken from
          PDF and text files.
        </p>
      </header>

      <Card>
        <CardContent className="p-5">
          <SearchForm defaultValue={rawQuery} />
          {queryError ? (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {queryError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {loadFailed ? (
        <FormStatus>Search could not load. Refresh the page and try again.</FormStatus>
      ) : null}

      {!query ? (
        <EmptyState
          icon={Search}
          title="Start with a word"
          description="Type at least 2 characters. For example, a topic, a module name, or a phrase from your notes."
        />
      ) : null}

      {query && totalResults === 0 && !loadFailed ? (
        <EmptyState
          icon={Search}
          title={`No matches for "${query}"`}
          description="Try a shorter word, a different spelling, or a word from the document text."
        />
      ) : null}

      {query && matchedSubjects.length > 0 ? (
        <section aria-labelledby="search-subjects" className="space-y-3">
          <h2
            id="search-subjects"
            className="flex items-center gap-2 text-lg font-semibold text-foreground"
          >
            <Library aria-hidden="true" className="size-4 text-primary" />
            Subjects
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {matchedSubjects.map((subject) => (
              <li key={subject.id}>
                <Link
                  href={`/dashboard/subjects/${subject.id}`}
                  className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="truncate text-sm font-medium text-foreground">
                    {subject.name}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {query && matchedModules.length > 0 ? (
        <section aria-labelledby="search-modules" className="space-y-3">
          <h2
            id="search-modules"
            className="flex items-center gap-2 text-lg font-semibold text-foreground"
          >
            <Layers aria-hidden="true" className="size-4 text-primary" />
            Modules
          </h2>
          <ul className="space-y-2">
            {matchedModules.map((module) => {
              const subject = subjectById.get(module.subject_id);
              return (
                <li key={module.id}>
                  <Link
                    href={`/dashboard/subjects/${module.subject_id}/modules/${module.id}`}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">
                        Module {module.module_number}: {module.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {subject?.name ?? "Subject"}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {query && items.length > 0 ? (
        <section aria-labelledby="search-items" className="space-y-3">
          <h2
            id="search-items"
            className="flex items-center gap-2 text-lg font-semibold text-foreground"
          >
            <FileText aria-hidden="true" className="size-4 text-primary" />
            Items
          </h2>
          <ul className="space-y-2">
            {items.map((item) => {
              const Icon = KIND_ICONS[item.kind];
              const href =
                item.kind === "book" ? `/dashboard/items/${item.id}` : moduleHref(item.module_id);
              return (
                <li key={item.id}>
                  <Link
                    href={href}
                    className="group flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10"
                    >
                      <Icon className="size-4 text-primary" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {ITEM_KIND_LABELS[item.kind]} · {moduleLabel(item.module_id)}
                      </span>
                      {snippet(item.description) ? (
                        <span className="mt-1.5 block text-sm leading-5 text-muted-foreground">
                          {snippet(item.description)}
                        </span>
                      ) : null}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {query &&
      items.length === 0 &&
      matchedSubjects.length === 0 &&
      matchedModules.length === 0 &&
      !loadFailed ? (
        <Card>
          <CardHeader>
            <CardTitle>Search tips</CardTitle>
            <CardDescription className="leading-6">
              Use fewer words and try again. Text search reads inside PDF and plain text files. It
              does not read photos or EPUB text.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}
    </div>
  );
}
