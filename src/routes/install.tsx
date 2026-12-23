import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MotionPage, MotionSection } from "@/components/app-motion";
import { getInstallGuide } from "@/lib/install-guide.functions";

export const Route = createFileRoute("/install")({
  head: () => ({
    meta: [
      { title: "Install App — SCU Archive" },
      { name: "description", content: "Install SCU - The Archive on your phone or desktop." },
    ],
  }),
  component: InstallPage,
});

function InstallPage() {
  const fetchGuide = useServerFn(getInstallGuide);
  const [device, setDevice] = useState("Android");
  const [browser, setBrowser] = useState("Chrome");
  const [goal, setGoal] = useState("Install on home screen");
  const [notes, setNotes] = useState("");
  const [steps, setSteps] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSteps("");
    try {
      const res = await fetchGuide({ data: { device, browser, goal, notes } });
      if (res.error) setError(res.error);
      else setSteps(res.steps);
    } catch {
      setError("Could not generate install instructions right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <MotionPage as="main" className="mx-auto max-w-2xl px-4 pb-24 pt-28 sm:px-6">
      <MotionSection>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">Web App</p>
        <h1 className="mt-2 flex items-center gap-3 text-4xl font-semibold glow-text">
          <Download className="h-8 w-8 text-primary" aria-hidden="true" />
          Install SCU Archive
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add the archive to your home screen or desktop for quick access. Choose your device below
          for step-by-step instructions.
        </p>
      </MotionSection>

      <MotionSection delay={0.05} className="glass mt-8 rounded-2xl p-6">
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="install-device">Device</Label>
            <Input
              id="install-device"
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              placeholder="Android, iPhone, Windows, macOS..."
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="install-browser">Browser</Label>
            <Input
              id="install-browser"
              value={browser}
              onChange={(e) => setBrowser(e.target.value)}
              placeholder="Chrome, Safari, Edge, Firefox..."
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="install-goal">Goal</Label>
            <Input
              id="install-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="install-notes">Notes (optional)</Label>
            <Textarea
              id="install-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any issues you ran into..."
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Get install steps
          </Button>
        </form>

        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {steps && (
          <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-border bg-secondary/40 p-4 font-sans text-sm leading-relaxed">
            {steps}
          </pre>
        )}
      </MotionSection>
    </MotionPage>
  );
}
