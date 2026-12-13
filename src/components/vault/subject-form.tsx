"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createSubjectAction, renameSubjectAction } from "@/app/actions/study";
import { FieldError } from "@/components/field-error";
import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { subjectFormSchema, type SubjectFormInput } from "@/lib/validation/study";

export function SubjectForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubjectFormInput>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: { name: "" },
  });

  const onSubmit = (values: SubjectFormInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("name", values.name);

    startTransition(async () => {
      const result = await createSubjectAction(formData);
      if (!result.ok) {
        setServerError(result.message);
        return;
      }
      toast.success(result.message);
      reset();
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <FormStatus>{serverError}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="subject-name">Subject name</Label>
        <Input
          id="subject-name"
          placeholder="Mathematics"
          disabled={pending}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "subject-name-error" : undefined}
          {...register("name")}
        />
        <FieldError id="subject-name-error" message={errors.name?.message} />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        {pending ? "Creating" : "Create subject"}
      </Button>
    </form>
  );
}

export function RenameSubjectForm({ id, defaultName }: { id: string; defaultName: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SubjectFormInput>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: { name: defaultName },
  });

  const onSubmit = (values: SubjectFormInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("id", id);
    formData.set("name", values.name);

    startTransition(async () => {
      const result = await renameSubjectAction(formData);
      if (!result.ok) {
        setServerError(result.message);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
      {serverError ? <FormStatus>{serverError}</FormStatus> : null}

      <div className="space-y-2">
        <Label htmlFor="subject-rename">Rename subject</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="subject-rename"
            disabled={pending}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "subject-rename-error" : undefined}
            {...register("name")}
          />
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
            Save name
          </Button>
        </div>
        <FieldError id="subject-rename-error" message={errors.name?.message} />
      </div>
    </form>
  );
}
