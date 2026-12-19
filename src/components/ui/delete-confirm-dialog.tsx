import type { ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  busyLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

/**
 * Reusable confirmation prompt for destructive admin deletions, backed by ConfirmDialog.
 * Prevents accidental data loss and blocks premature dismissal while async deletion is in flight.
 */
export function DeleteConfirmDialog({
  open,
  onOpenChange,
  title,
  description = "This action cannot be undone.",
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  busyLabel = "Deleting…",
  busy = false,
  onConfirm,
}: DeleteConfirmDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      variant="destructive"
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      busyLabel={busyLabel}
      busy={busy}
      onConfirm={onConfirm}
    />
  );
}
