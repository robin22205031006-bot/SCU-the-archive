import { Loader2 } from "lucide-react";

export function AuthLoadingFallback({
  message = "Checking your session…",
}: {
  message?: string;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col items-center justify-center gap-3 px-5 py-16 text-center"
    >
      <Loader2 className="h-7 w-7 animate-spin text-accent" aria-hidden="true" />
      <p className="text-sm font-medium text-muted-foreground">{message}</p>
    </main>
  );
}
