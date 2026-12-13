"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { sendSubjectAction } from "@/app/actions/study";
import { FieldError } from "@/components/field-error";
import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendSubjectFormSchema, type SendSubjectFormInput } from "@/lib/validation/study";

export function ShareSubjectForm({ subjectId }: { subjectId: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SendSubjectFormInput>({
    resolver: zodResolver(sendSubjectFormSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = (values: SendSubjectFormInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("id", subjectId);
    formData.set("email", values.email);

    startTransition(async () => {
      const result = await sendSubjectAction(formData);
      if (!result.ok) {
        setServerError(result.message);
        return;
      }

      toast.success(result.message);
      reset();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <FormStatus>{serverError}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="share-email">Their email address</Label>
        <Input
          id="share-email"
          type="email"
          autoComplete="email"
          placeholder="friend@example.com"
          disabled={pending}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "share-email-error" : undefined}
          {...register("email")}
        />
        <FieldError id="share-email-error" message={errors.email?.message} />
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        No email is sent. They must sign in with this exact email and open their dashboard. The copy
        waits there until they add it. Your copy stays. Subjects over 100 MB cannot be sent.
      </p>

      <Button type="submit" disabled={pending} className="gap-2">
        {pending ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Send aria-hidden="true" />
        )}
        {pending ? "Sending" : "Send subject"}
      </Button>
    </form>
  );
}
