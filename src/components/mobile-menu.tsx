import { Link } from "@tanstack/react-router";
import { LayoutModePicker } from "@/components/layout-mode-select";
import { Menu } from "lucide-react";
import { useState, type ComponentType } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { UiStylePicker } from "@/components/ui-style-picker";
import { useUIFeedback } from "@/hooks/use-ui-feedback";

type Tool = {
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  on?: boolean;
  /** Close the menu first (for tools that open their own panel). */
  closeMenu?: boolean;
};
type Item = { to: string; label: string; icon: ComponentType<{ className?: string }> };

export function MobileMenu({
  main,
  extra,
  tools = [],
}: {
  main: Item[];
  extra: Item[];
  tools?: Tool[];
}) {
  const [open, setOpen] = useState(false);
  const { triggerNavigation: playSnap, triggerClick: playClick } = useUIFeedback();
  const row = (t: Item) => {
    const Icon = t.icon;
    return (
      <Link
        key={t.to}
        to={t.to as never}
        onClick={(e) => {
          playSnap(e);
          setOpen(false);
        }}
        activeOptions={{ exact: t.to === "/" }}
        activeProps={{ className: "bg-secondary text-foreground" }}
        inactiveProps={{ className: "text-muted-foreground" }}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:text-foreground"
      >
        <Icon className="h-4 w-4 text-accent" />
        {t.label}
      </Link>
    );
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        playSnap();
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <button
          aria-label="Open menu"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Sentinels</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-1">
          {main.map(row)}
          <p className="mt-4 px-3 text-xs uppercase tracking-wider text-muted-foreground">
            Explore
          </p>
          {extra.map(row)}
          {tools.length > 0 && (
            <p className="mt-4 px-3 text-xs uppercase tracking-wider text-muted-foreground">
              Settings
            </p>
          )}
          {tools.map((t) => {
            const I = t.icon;
            return (
              <button
                key={t.label}
                onClick={(e) => {
                  playClick(e);
                  if (t.closeMenu) setOpen(false);
                  t.onClick();
                }}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:text-foreground ${t.on ? "text-accent" : "text-muted-foreground"}`}
              >
                <I className="h-4 w-4 text-accent" />
                {t.label}
              </button>
            );
          })}
          <p className="mt-4 px-3 text-xs uppercase tracking-wider text-muted-foreground">
            Interface UI
          </p>
          <div className="px-3 pt-1">
            <UiStylePicker />
          </div>
          <p className="mt-4 px-3 text-xs uppercase tracking-wider text-muted-foreground">Layout</p>
          <div className="px-3 pt-1">
            <LayoutModePicker />
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
