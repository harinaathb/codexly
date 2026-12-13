import { CircleAlert, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function FormStatus({
  children,
  tone = "error",
  className,
}: {
  children: ReactNode;
  tone?: "error" | "success";
  className?: string;
}) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm",
        tone === "error"
          ? "border-primary/40 bg-primary/10 text-foreground"
          : "border-border bg-secondary text-foreground",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 size-4 shrink-0", tone === "error" ? "text-primary" : "text-primary")}
      />
      <span>{children}</span>
    </div>
  );
}
