"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createLinkAction } from "@/app/actions/study";
import { FieldError } from "@/components/field-error";
import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createLinkSchema, type CreateLinkInput } from "@/lib/validation/study";

export function LinkForm({ moduleId }: { moduleId: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateLinkInput>({
    resolver: zodResolver(createLinkSchema),
    defaultValues: { moduleId, title: "", url: "", description: "" },
  });

  const onSubmit = (values: CreateLinkInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("moduleId", moduleId);
    formData.set("title", values.title);
    formData.set("url", values.url);
    formData.set("description", values.description ?? "");

    startTransition(async () => {
      const result = await createLinkAction(formData);
      if (!result.ok) {
        setServerError(result.message);
        return;
      }
      toast.success(result.message);
      reset({ moduleId, title: "", url: "", description: "" });
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <FormStatus>{serverError}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="link-title">Title</Label>
        <Input
          id="link-title"
          placeholder="ChatGPT study notes"
          disabled={pending}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "link-title-error" : undefined}
          {...register("title")}
        />
        <FieldError id="link-title-error" message={errors.title?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="link-url">Link</Label>
        <Input
          id="link-url"
          type="url"
          inputMode="url"
          placeholder="https://example.com/thread"
          disabled={pending}
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={errors.url ? "link-url-error" : undefined}
          {...register("url")}
        />
        <FieldError id="link-url-error" message={errors.url?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="link-description">Summary (optional)</Label>
        <Textarea
          id="link-description"
          placeholder="What this link covers, so it still helps if the link dies."
          disabled={pending}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? "link-description-error" : undefined}
          {...register("description")}
        />
        <FieldError id="link-description-error" message={errors.description?.message} />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        {pending ? "Saving" : "Save link"}
      </Button>
    </form>
  );
}
