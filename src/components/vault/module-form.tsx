"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createModuleAction, updateModuleAction } from "@/app/actions/study";
import { FieldError } from "@/components/field-error";
import { FormStatus } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { moduleFormSchema, type ModuleFormInput } from "@/lib/validation/study";

export function ModuleForm({ subjectId }: { subjectId: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ModuleFormInput>({
    resolver: zodResolver(moduleFormSchema),
    defaultValues: { moduleNumber: "", name: "" },
  });

  const onSubmit = (values: ModuleFormInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("subjectId", subjectId);
    formData.set("moduleNumber", values.moduleNumber);
    formData.set("name", values.name);

    startTransition(async () => {
      const result = await createModuleAction(formData);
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

      <div className="grid gap-4 sm:grid-cols-[7rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor="module-number">Number</Label>
          <Input
            id="module-number"
            inputMode="numeric"
            placeholder="1"
            disabled={pending}
            aria-invalid={errors.moduleNumber ? true : undefined}
            aria-describedby={errors.moduleNumber ? "module-number-error" : undefined}
            {...register("moduleNumber")}
          />
          <FieldError id="module-number-error" message={errors.moduleNumber?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="module-name">Module name</Label>
          <Input
            id="module-name"
            placeholder="Algebra and functions"
            disabled={pending}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "module-name-error" : undefined}
            {...register("name")}
          />
          <FieldError id="module-name-error" message={errors.name?.message} />
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        {pending ? "Creating" : "Create module"}
      </Button>
    </form>
  );
}

export function ModuleEditForm({
  id,
  defaultNumber,
  defaultName,
}: {
  id: string;
  defaultNumber: number;
  defaultName: string;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ModuleFormInput>({
    resolver: zodResolver(moduleFormSchema),
    defaultValues: { moduleNumber: String(defaultNumber), name: defaultName },
  });

  const onSubmit = (values: ModuleFormInput) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("id", id);
    formData.set("moduleNumber", values.moduleNumber);
    formData.set("name", values.name);

    startTransition(async () => {
      const result = await updateModuleAction(formData);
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

      <div className="grid gap-3 sm:grid-cols-[7rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor="module-edit-number">Number</Label>
          <Input
            id="module-edit-number"
            inputMode="numeric"
            disabled={pending}
            aria-invalid={errors.moduleNumber ? true : undefined}
            aria-describedby={errors.moduleNumber ? "module-edit-number-error" : undefined}
            {...register("moduleNumber")}
          />
          <FieldError id="module-edit-number-error" message={errors.moduleNumber?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="module-edit-name">Name</Label>
          <Input
            id="module-edit-name"
            disabled={pending}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "module-edit-name-error" : undefined}
            {...register("name")}
          />
          <FieldError id="module-edit-name-error" message={errors.name?.message} />
        </div>
      </div>

      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        Save module
      </Button>
    </form>
  );
}
