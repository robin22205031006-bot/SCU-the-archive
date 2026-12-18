import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface PasswordInputProps extends Omit<React.ComponentProps<"input">, "type"> {
  showPassword?: boolean | undefined;
  onShowPasswordChange?: ((show: boolean) => void) | undefined;
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, showPassword: controlledShow, onShowPasswordChange, ...props }, ref) => {
    const [uncontrolledShow, setUncontrolledShow] = React.useState(false);
    const isControlled = controlledShow !== undefined;
    const isVisible = isControlled ? controlledShow : uncontrolledShow;

    const toggle = () => {
      const next = !isVisible;
      if (!isControlled) setUncontrolledShow(next);
      onShowPasswordChange?.(next);
    };

    // The eye sits inside the field: the input keeps its own (per-style) border, background,
    // radius and focus ring (shown while either part has focus), and reserves room on the right so text never runs under the button.
    return (
      <div className="relative w-full min-w-0 [&:has(>button:focus-visible)>input]:ring-1 [&:has(>button:focus-visible)>input]:ring-ring">
        <Input
          ref={ref}
          type={isVisible ? "text" : "password"}
          className={cn("pr-11", className)}
          {...props}
        />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={isVisible}
          aria-label={isVisible ? "Turn show password mode off" : "Turn show password mode on"}
          title={isVisible ? "Hide password" : "Show password"}
          data-testid="password-visibility-toggle"
          className="scu-field-btn absolute inset-y-px right-px grid w-10 place-items-center rounded-r-md bg-transparent text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
        >
          {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          <span className="sr-only">{isVisible ? "On" : "Off"}</span>
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
