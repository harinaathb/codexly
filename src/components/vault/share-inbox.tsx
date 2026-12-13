"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { acceptSubjectShareAction, declineSubjectShareAction } from "@/app/actions/study";
import { Button } from "@/components/ui/button";

export function ShareInboxItem({
  id,
  subjectName,
  createdAt,
}: {
  id: string;
  subjectName: string;
  createdAt: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [currentAction, setCurrentAction] = useState<"accept" | "decline" | null>(null);

  const answer = (choice: "accept" | "decline") => {
    setError(null);
    setCurrentAction(choice);
    const formData = new FormData();
    formData.set("id", id);

    startTransition(async () => {
      const action = choice === "accept" ? acceptSubjectShareAction : declineSubjectShareAction;
      const result = await action(formData);
      setCurrentAction(null);

      if (!result.ok) {
        setError(result.message);
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  };

  const sentOn = new Date(createdAt).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <li className="space-y-3 rounded-lg border border-border bg-background p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{subjectName}</p>
        <p className="mt-1 text-xs text-muted-foreground">Sent on {sentOn}</p>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => answer("accept")} disabled={pending} className="gap-2">
          {pending && currentAction === "accept" ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : null}
          {pending && currentAction === "accept" ? "Adding" : "Add to my vault"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => answer("decline")}
          disabled={pending}
          className="gap-2"
        >
          {pending && currentAction === "decline" ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : null}
          Ignore
        </Button>
      </div>
    </li>
  );
}
