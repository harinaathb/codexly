"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import type { StudyActionResult } from "@/app/actions/study";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function DeleteButton({
  id,
  action,
  confirmMessage,
  label = "Delete",
  confirmTitle = "Delete this?",
  confirmLabel = "Delete",
  showLabel = false,
  redirectTo,
}: {
  id: string;
  action: (formData: FormData) => Promise<StudyActionResult>;
  confirmMessage: string;
  label?: string;
  confirmTitle?: string;
  confirmLabel?: string;
  showLabel?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onDelete = () => {
    setError(null);
    const formData = new FormData();
    formData.set("id", id);

    startTransition(async () => {
      const result = await action(formData);
      if (!result.ok) {
        setError(result.message);
        toast.error(result.message);
        return;
      }

      setOpen(false);
      toast.success(result.message);

      if (redirectTo) {
        router.push(redirectTo);
        router.refresh();
        return;
      }

      router.refresh();
    });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        aria-label={label}
        aria-haspopup="dialog"
        className="text-muted-foreground hover:text-foreground"
      >
        <Trash2 aria-hidden="true" />
        {showLabel ? <span>{label}</span> : null}
      </Button>

      <ConfirmDialog
        open={open}
        title={confirmTitle}
        description={confirmMessage}
        confirmLabel={confirmLabel}
        pendingLabel="Deleting"
        pending={pending}
        error={error}
        onConfirm={onDelete}
        onCancel={() => {
          if (!pending) {
            setOpen(false);
          }
        }}
      />
    </>
  );
}
