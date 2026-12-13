import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  FolderOpen,
  Images,
  Link2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { deleteItemAction } from "@/app/actions/study";
import { FormStatus } from "@/components/form-status";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteButton } from "@/components/vault/delete-button";
import { LinkForm } from "@/components/vault/link-form";
import { UploadForm } from "@/components/vault/upload-form";
import { readUploadLimits } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { uuidSchema } from "@/lib/validation/study";
import { formatBytes } from "@/lib/validation/uploads";
import { cn } from "@/lib/utils";

type ItemRow = Database["public"]["Tables"]["items"]["Row"];

function SectionCard({
  title,
  description,
  icon: Icon,
  count,
  children,
}: {
  title: string;
  description: string;
  icon: typeof BookOpen;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-lg bg-primary/10"
            >
              <Icon className="size-4 text-primary" />
            </span>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription className="mt-1 leading-5">{description}</CardDescription>
            </div>
          </div>
          <span className="shrink-0 rounded-md bg-secondary px-2 py-1 font-mono text-xs text-foreground">
            {count}
          </span>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ItemMeta({ item }: { item: ItemRow }) {
  const parts = [
    item.size_bytes !== null ? formatBytes(item.size_bytes) : null,
    new Date(item.created_at).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  ].filter((part): part is string => part !== null);

  return <span className="text-xs text-muted-foreground">{parts.join(" · ")}</span>;
}

export default async function ModulePage({
  params,
}: {
  params: Promise<{ id: string; moduleId: string }>;
}) {
  const { id, moduleId } = await params;
  if (!uuidSchema.safeParse(id).success || !uuidSchema.safeParse(moduleId).success) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const moduleResult = await supabase
    .from("modules")
    .select("id, subject_id, module_number, name")
    .eq("id", moduleId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!moduleResult.data || moduleResult.data.subject_id !== id) {
    notFound();
  }

  const moduleRow = moduleResult.data;

  const [subjectResult, itemsResult] = await Promise.all([
    supabase.from("subjects").select("id, name").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase
      .from("items")
      .select("*")
      .eq("module_id", moduleRow.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const subject = subjectResult.data;
  const items = itemsResult.data ?? [];

  const books = items.filter((item) => item.kind === "book");
  const links = items.filter((item) => item.kind === "link");
  const files = items.filter((item) => item.kind === "file");
  const photos = items.filter((item) => item.kind === "photo");

  const photoPaths = photos.flatMap((photo) => (photo.storage_path ? [photo.storage_path] : []));
  const photoUrls = new Map<string, string>();

  if (photoPaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("vault")
      .createSignedUrls(photoPaths, 60 * 60);

    for (const entry of signed ?? []) {
      if (entry.signedUrl && entry.path) {
        photoUrls.set(entry.path, entry.signedUrl);
      }
    }
  }

  const limits = readUploadLimits();

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link
          href={`/dashboard/subjects/${moduleRow.subject_id}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {subject?.name ?? "Back to subject"}
        </Link>

        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
            Module {moduleRow.module_number}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {moduleRow.name}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"} on this module.
          </p>
        </header>
      </div>

      {itemsResult.error ? (
        <FormStatus>Could not load this module. Refresh the page and try again.</FormStatus>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upload</CardTitle>
            <CardDescription className="leading-6">
              Add a book, a file, or a photo. Uploads go to the private vault and appear below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UploadForm
              moduleId={moduleRow.id}
              maxUploadMb={limits.maxUploadMb}
              quotaMb={limits.quotaMb}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Save an LLM link</CardTitle>
            <CardDescription className="leading-6">
              Keep a chat or prompt link with a short summary, so the notes survive a dead link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LinkForm moduleId={moduleRow.id} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Books"
          description="PDF and EPUB. Open a book inside the app."
          icon={BookOpen}
          count={books.length}
        >
          {books.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No books yet"
              description="Upload a PDF or EPUB above and choose the Book section."
            />
          ) : (
            <ul className="divide-y divide-border">
              {books.map((book) => (
                <li key={book.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary"
                  >
                    <BookOpen className="size-4 text-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{book.title}</p>
                    <ItemMeta item={book} />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={`/dashboard/items/${book.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-8 px-2.5",
                      )}
                    >
                      Open
                    </Link>
                    <a
                      href={`/api/download/${book.id}`}
                      aria-label={`Download ${book.title}`}
                      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Download aria-hidden="true" className="size-4" />
                    </a>
                    <DeleteButton
                      id={book.id}
                      action={deleteItemAction}
                      confirmMessage={`Delete "${book.title}" and its file? This cannot be undone.`}
                      label={`Delete ${book.title}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="LLM Links"
          description="Chats, prompts, and notes from other tools."
          icon={Link2}
          count={links.length}
        >
          {links.length === 0 ? (
            <EmptyState
              icon={Link2}
              title="No links yet"
              description="Save an LLM link above, with a summary that keeps the value."
            />
          ) : (
            <ul className="space-y-3">
              {links.map((link) => (
                <li key={link.id} className="rounded-lg border border-border bg-background p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={link.url ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="truncate">{link.title}</span>
                        <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                      </a>
                      {link.description ? (
                        <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-6 text-muted-foreground">
                          {link.description}
                        </p>
                      ) : null}
                      <p className="mt-2">
                        <ItemMeta item={link} />
                      </p>
                    </div>
                    <DeleteButton
                      id={link.id}
                      action={deleteItemAction}
                      confirmMessage={`Delete the link "${link.title}"? This cannot be undone.`}
                      label={`Delete ${link.title}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Files"
          description="Any safe file type, downloaded when you ask."
          icon={FolderOpen}
          count={files.length}
        >
          {files.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No files yet"
              description="Upload a document or archive above and choose the File section."
            />
          ) : (
            <ul className="divide-y divide-border">
              {files.map((file) => (
                <li key={file.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary"
                  >
                    <FolderOpen className="size-4 text-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{file.title}</p>
                    <ItemMeta item={file} />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={`/api/download/${file.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-8 px-2.5",
                      )}
                    >
                      Download
                    </Link>
                    <DeleteButton
                      id={file.id}
                      action={deleteItemAction}
                      confirmMessage={`Delete "${file.title}" and its file? This cannot be undone.`}
                      label={`Delete ${file.title}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Photos"
          description="A grid of images from your device or camera."
          icon={Images}
          count={photos.length}
        >
          {photos.length === 0 ? (
            <EmptyState
              icon={Images}
              title="No photos yet"
              description="Upload an image above and choose the Photo section."
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo) => {
                const url = photo.storage_path ? photoUrls.get(photo.storage_path) : undefined;
                return (
                  <li key={photo.id} className="space-y-2">
                    <div className="relative aspect-square overflow-hidden rounded-lg border border-border bg-secondary">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block size-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Image
                            src={url}
                            alt={photo.title}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 45vw, 200px"
                            className="object-cover"
                          />
                        </a>
                      ) : (
                        <div className="flex size-full items-center justify-center">
                          <Images aria-hidden="true" className="size-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {photo.title}
                      </p>
                      <DeleteButton
                        id={photo.id}
                        action={deleteItemAction}
                        confirmMessage={`Delete the photo "${photo.title}"? This cannot be undone.`}
                        label={`Delete ${photo.title}`}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
