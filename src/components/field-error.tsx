import { CircleAlert } from "lucide-react";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="flex items-center gap-1.5 text-sm text-foreground">
      <CircleAlert aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
      {message}
    </p>
  );
}
