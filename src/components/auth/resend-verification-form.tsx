"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { resendVerificationAction } from "@/app/actions/auth";
import { FieldError } from "@/components/field-error";
import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resendVerificationSchema, type ResendVerificationInput } from "@/lib/validation/auth";

export function ResendVerificationForm({ defaultEmail }: { defaultEmail: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendVerificationInput>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: defaultEmail },
  });

  const onSubmit = (values: ResendVerificationInput) => {
    setMessage(null);
    setServerError(null);
    const formData = new FormData();
    formData.set("email", values.email);

    startTransition(async () => {
      const result = await resendVerificationAction(formData);
      if (result.ok) {
        setMessage(result.message);
      } else {
        setServerError(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <FormStatus>{serverError}</FormStatus> : null}
      {message ? <FormStatus tone="success">{message}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="resend-email">Email</Label>
        <Input
          id="resend-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={pending}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "resend-email-error" : undefined}
          {...register("email")}
        />
        <FieldError id="resend-email-error" message={errors.email?.message} />
      </div>

      <Button type="submit" variant="outline" className="w-full" disabled={pending}>
        {pending ? (
          <>
            <Loader2 aria-hidden="true" className="animate-spin" />
            Sending link
          </>
        ) : (
          "Resend verification link"
        )}
      </Button>
    </form>
  );
}
