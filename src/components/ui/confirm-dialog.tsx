import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type ConfirmDialogVariant = "destructive" | "warning" | "default";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Optional extra body content (e.g. affected records or storage keys). */
  details?: ReactNode;
  /** Visual tone for the icon and primary action button. Defaults to "destructive". */
  variant?: ConfirmDialogVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  busyLabel?: string;
  /** External busy override; internal pending state is also tracked for async onConfirm. */
  busy?: boolean;
  /** When set, the user must type this exact phrase before the confirm button unlocks. */
  requireConfirmText?: string;
  /** Optional custom icon; pass null to hide the icon. */
  icon?: ReactNode | null;
  onConfirm: () => void | Promise<void>;
}

const VARIANT_ACTION_CLASS: Record<ConfirmDialogVariant, string> = {
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  warning: "bg-amber-600 text-white hover:bg-amber-600/90 dark:bg-amber-500 dark:text-black",
  default: "",
};

const VARIANT_ICON_CLASS: Record<ConfirmDialogVariant, string> = {
  destructive: "bg-destructive/15 text-destructive",
  warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  default: "bg-accent/15 text-accent",
};

/**
 * Reusable confirmation dialog for destructive or high-impact actions such as deleting
 * archive records, clearing local storage state, or resetting user settings.
 * Prevents dismissal while an async action is in flight and supports optional typed confirmation.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description = "This action cannot be undone.",
  details,
  variant = "destructive",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busyLabel = "Working…",
  busy = false,
  requireConfirmText,
  icon,
  onConfirm,
}: ConfirmDialogProps) {
  const [internalBusy, setInternalBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const isBusy = busy || internalBusy;
  const phrase = requireConfirmText?.trim() ?? "";
  const needsPhrase = phrase.length > 0;
  const phraseMatches = !needsPhrase || typed.trim() === phrase;

  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);

  const handleConfirm = async () => {
    if (isBusy || !phraseMatches) return;
    const result = onConfirm();
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setInternalBusy(true);
      try {
        await result;
      } finally {
        setInternalBusy(false);
      }
    }
  };

  const renderedIcon =
    icon === null ? null : icon !== undefined ? (
      icon
    ) : variant === "default" ? (
      <Info className="h-4 w-4" aria-hidden="true" />
    ) : (
      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
    );

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) onOpenChange(false);
      }}
    >
      <AlertDialogContent data-testid="confirm-dialog">
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            {renderedIcon && (
              <span
                className={cn(
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full",
                  VARIANT_ICON_CLASS[variant],
                )}
              >
                {renderedIcon}
              </span>
            )}
            <div className="grid gap-1.5 text-left">
              <AlertDialogTitle>{title}</AlertDialogTitle>
              {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
            </div>
          </div>
        </AlertDialogHeader>

        {details && <div className="text-xs text-muted-foreground">{details}</div>}

        {needsPhrase && (
          <label className="grid gap-1.5 text-xs">
            <span className="text-muted-foreground">
              Type <strong className="font-mono text-foreground">{phrase}</strong> to confirm:
            </span>
            <Input
              value={typed}
              disabled={isBusy}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={phrase}
              autoComplete="off"
              data-testid="confirm-dialog-input"
            />
          </label>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            disabled={isBusy || !phraseMatches}
            onClick={(event) => {
              event.preventDefault();
              void handleConfirm();
            }}
            className={cn(VARIANT_ACTION_CLASS[variant])}
            data-testid="confirm-dialog-action"
          >
            {isBusy ? busyLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
