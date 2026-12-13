"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UploadKindValue, UploadResult } from "@/lib/validation/uploads";

const KIND_OPTIONS: { value: UploadKindValue; label: string; hint: string }[] = [
  { value: "book", label: "Book", hint: "PDF or EPUB" },
  { value: "file", label: "File", hint: "Any safe file type" },
  { value: "photo", label: "Photo", hint: "JPG, PNG, WEBP, or GIF" },
];

export function UploadForm({
  moduleId,
  maxUploadMb,
  quotaMb,
}: {
  moduleId: string;
  maxUploadMb: number;
  quotaMb: number;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const form = event.currentTarget;
    const file = form.elements.namedItem("file");

    if (!(file instanceof HTMLInputElement) || !file.files || file.files.length === 0) {
      setError("Choose a file to upload.");
      return;
    }

    const formData = new FormData(form);

    startTransition(async () => {
      try {
        const response = await fetch("/api/upload", { method: "POST", body: formData });
        const payload = (await response.json()) as UploadResult;

        if (!payload.ok) {
          setError(payload.message);
          return;
        }

        setSuccess(payload.message);
        formRef.current?.reset();
        router.refresh();
      } catch {
        setError("The upload failed. Check your connection and try again.");
      }
    });
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      {error ? <FormStatus>{error}</FormStatus> : null}
      {success ? <FormStatus tone="success">{success}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="upload-kind">Section</Label>
        <select
          id="upload-kind"
          name="kind"
          defaultValue="book"
          disabled={pending}
          className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {KIND_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label} ({option.hint})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="upload-title">Title</Label>
        <Input
          id="upload-title"
          name="title"
          placeholder="Module 1 notes"
          maxLength={200}
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="upload-file">File</Label>
        <Input id="upload-file" name="file" type="file" disabled={pending} />
        <p className="text-xs leading-5 text-muted-foreground">
          Up to {maxUploadMb} MB per file. Your account holds {quotaMb} MB in total.
        </p>
      </div>

      <input type="hidden" name="moduleId" value={moduleId} />

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        {pending ? "Uploading" : "Upload"}
      </Button>
    </form>
  );
}
