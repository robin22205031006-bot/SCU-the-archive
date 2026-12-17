import { Monitor, MonitorSmartphone, Smartphone } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from "@/components/ui/select";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import {
  LAYOUT_MODES,
  layoutModeLabel,
  parseLayoutMode,
  setLayoutMode,
  type LayoutMode,
} from "@/lib/layout-mode";

function LayoutIcon({ mode, className }: { mode: LayoutMode; className?: string }) {
  const Icon = mode === "pc" ? Monitor : mode === "phone" ? Smartphone : MonitorSmartphone;
  return <Icon className={className} aria-hidden="true" />;
}

/** Header chip: Auto / PC / Phone layout, shown beside the UI style switch in every style. */
export function LayoutModeSelect({
  className = "",
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "nexus" | "manga";
}) {
  const mode = useLayoutMode();
  const triggerClass =
    variant === "nexus"
      ? "scu-tactile h-7 w-auto shrink-0 gap-1 whitespace-nowrap rounded-full border-cyan-400/35 bg-slate-900/75 px-2 text-[11px] font-medium text-cyan-200 hover:border-cyan-300/60"
      : variant === "manga"
        ? "scu-tactile h-7 w-auto shrink-0 gap-1 whitespace-nowrap rounded-none border border-border bg-background px-2 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground hover:border-primary"
        : "scu-tactile h-7 w-auto shrink-0 gap-1 whitespace-nowrap rounded-full border-border/70 bg-secondary/70 px-2 text-[11px] font-medium text-foreground";
  return (
    <Select value={mode} onValueChange={(v) => setLayoutMode(parseLayoutMode(v))}>
      <SelectTrigger
        aria-label={`Layout: ${layoutModeLabel(mode)}`}
        title="Layout: Auto, PC or Phone"
        data-testid="layout-mode-select"
        className={`${triggerClass} ${className}`}
      >
        <LayoutIcon mode={mode} className="h-3 w-3 shrink-0 text-accent" />
        <b className="hidden font-[inherit] sm:inline">{layoutModeLabel(mode)}</b>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          <SelectLabel>Layout</SelectLabel>
          {LAYOUT_MODES.map((m) => (
            <SelectItem key={m.id} value={m.id} data-layout-option={m.id}>
              <span className="font-medium">{m.label}</span>
              <span className="ml-2 text-xs text-muted-foreground">· {m.desc}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Settings-panel version: a labelled segmented control. */
export function LayoutModePicker() {
  const mode = useLayoutMode();
  return (
    <div role="radiogroup" aria-label="Layout" className="flex flex-wrap gap-1.5">
      {LAYOUT_MODES.map((m) => {
        const on = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={on}
            title={m.desc}
            onClick={() => setLayoutMode(m.id)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${
              on
                ? "border-accent bg-secondary text-foreground"
                : "border-border bg-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutIcon mode={m.id} className="h-3.5 w-3.5" />
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
