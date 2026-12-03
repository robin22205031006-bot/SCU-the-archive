import { toast } from "sonner";

/**
 * Success toast with an Undo action for reversible staff edits. `undo` must run a checked write
 * that restores the previous value; its own failure is reported, never swallowed.
 */
export function toastWithUndo(
  message: string,
  undo: () => Promise<unknown>,
  opts: { undone?: string; duration?: number } = {},
): void {
  let used = false;
  toast.success(message, {
    duration: opts.duration ?? 8000,
    action: {
      label: "Undo",
      onClick: () => {
        if (used) return;
        used = true;
        void undo().then(
          () => toast.success(opts.undone ?? "Change undone"),
          (error: unknown) =>
            toast.error(error instanceof Error ? error.message : "The change could not be undone."),
        );
      },
    },
  });
}
