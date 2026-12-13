import { ArrowLeft, BookOpen, Download, FileText } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { FormStatus } from "@/components/form-status";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/study";
import { formatBytes } from "@/lib/validation/uploads";
import { cn } from "@/lib/utils";

const VIEW_TTL_SECONDS = 60 * 60;

export default async function BookViewerPage({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  if (!uuidSchema.safeParse(itemId).success) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const itemResult = await supabase
    .from("items")
    .select("*")
    .eq("id", itemId)
    .eq("user_id", user.id)
    .eq("kind", "book")
    .maybeSingle();

  if (!itemResult.data) {
    notFound();
  }

  const book = itemResult.data;

  const moduleResult = await supabase
    .from("modules")
    .select("id, subject_id, module_number, name")
    .eq("id", book.module_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const moduleRow = moduleResult.data;

  const subjectResult = moduleRow
    ? await supabase
        .from("subjects")
        .select("id, name")
        .eq("id", moduleRow.subject_id)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  const subject = subjectResult.data;

  const lowerPath = book.storage_path?.toLowerCase() ?? "";
  const isPdf = book.mime_type === "application/pdf" || lowerPath.endsWith(".pdf");

  let signedUrl: string | null = null;
  let signedError = false;

  if (book.storage_path) {
    const { data: signed, error } = await supabase.storage
      .from("vault")
      .createSignedUrl(book.storage_path, VIEW_TTL_SECONDS);

    if (error || !signed?.signedUrl) {
      signedError = true;
    } else {
      signedUrl = signed.signedUrl;
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Link
          href={
            moduleRow
              ? `/dashboard/subjects/${moduleRow.subject_id}/modules/${moduleRow.id}`
              : "/dashboard"
          }
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {moduleRow ? `Module ${moduleRow.module_number}: ${moduleRow.name}` : "Back to dashboard"}
        </Link>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              Book{subject ? ` · ${subject.name}` : ""}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {book.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {book.size_bytes !== null ? `${formatBytes(book.size_bytes)} · ` : ""}
              {isPdf ? "PDF" : "EPUB"}
            </p>
          </div>
          <a
            href={`/api/download/${book.id}`}
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <Download aria-hidden="true" className="size-4" />
            Download
          </a>
        </header>
      </div>

      {signedError ? (
        <FormStatus>Could not open this book. Refresh the page and try again.</FormStatus>
      ) : null}

      {!book.storage_path ? (
        <FormStatus>This book has no stored file. Delete it and upload it again.</FormStatus>
      ) : null}

      {signedUrl && isPdf ? (
        <object
          data={signedUrl}
          type="application/pdf"
          aria-label={`Book viewer for ${book.title}`}
          className="h-[75vh] w-full rounded-xl border border-border bg-card"
        >
          <div className="p-6">
            <p className="text-sm text-muted-foreground">
              Your browser cannot show PDF files inline. Use the download button above.
            </p>
          </div>
        </object>
      ) : null}

      {signedUrl && !isPdf ? (
        <Card>
          <CardHeader className="gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-primary/10"
            >
              <FileText className="size-5 text-primary" />
            </span>
            <CardTitle>EPUB in the download</CardTitle>
            <CardDescription className="leading-6">
              The app cannot show EPUB files inside the page. Download the book and open it in your
              reader. The signed link in the download expires after one minute.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a
              href={`/api/download/${book.id}`}
              className={cn(buttonVariants({ variant: "default" }), "gap-2")}
            >
              <Download aria-hidden="true" className="size-4" />
              Download EPUB
            </a>
          </CardContent>
        </Card>
      ) : null}

      {!signedUrl && !signedError && book.storage_path ? (
        <Card>
          <CardContent className="flex items-center gap-3 p-6">
            <BookOpen aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Preparing the book viewer.</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
