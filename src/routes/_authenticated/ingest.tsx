import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  GitMerge,
  PlusCircle,
  RefreshCw,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsAdmin } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";
import { invalidateArchive } from "@/lib/archive-sync";
import { CODEX_EDITS_KEY, readCodexEdits } from "@/lib/codex-edits";
import { analyzeLore, applySmartLore } from "@/lib/ingest.functions";
import {
  buildSmartIngestPlan,
  type SmartIngestItem,
  type SmartIngestPlan,
  type SmartResolution,
} from "@/lib/smart-ingest";
import {
  combineSmartIngestInputs,
  SMART_INGEST_ACCEPT,
} from "@/utils/smartDocParser";
import { MotionPage, MotionSection } from "@/components/app-motion";

export const Route = createFileRoute("/_authenticated/ingest")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Smart Lore Ingest — SCU Admin" },
      {
        name: "description",
        content:
          "Upload DOCX, PDF, text files, or write story updates directly to sync across all SCU UIs with conflict resolution.",
      },
      { property: "og:title", content: "Smart Lore Ingest — SCU Admin" },
      {
        property: "og:description",
        content:
          "Upload DOCX, PDF, text files, or write story updates directly to sync across all SCU UIs with conflict resolution.",
      },
    ],
  }),
  component: SmartIngestPage,
});

type Stage = "idle" | "reading" | "analyzing" | "saving";

interface PushResult {
  created: number;
  updated: number;
  merged: number;
  filledGaps: number;
  events: number;
  codexSynced: boolean;
  skipped: number;
  warnings: string[];
}

const RES_LABELS: Record<SmartResolution, string> = {
  incoming: "Use incoming",
  merge: "Merge both",
  fill_missing: "Fill missing UI",
  keep: "Keep existing",
};

function SmartIngestPage() {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const analyze = useServerFn(analyzeLore);
  const pushSmart = useServerFn(applySmartLore);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [directText, setDirectText] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [showSyncInfo, setShowSyncInfo] = useState(false);

  // Analyzed state ready to review / push
  const [sourcePayload, setSourcePayload] = useState<{ label: string; text: string } | null>(null);
  const [plan, setPlan] = useState<SmartIngestPlan | null>(null);
  const [decisions, setDecisions] = useState<Record<string, SmartResolution>>({});
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [lastResult, setLastResult] = useState<PushResult | null>(null);

  const conflictItems = useMemo(
    () => (plan ? plan.items.filter((i) => i.action === "conflict") : []),
    [plan],
  );
  const pendingPushCount = useMemo(() => {
    if (!plan) return 0;
    return plan.items.filter((i) => (decisions[i.id] ?? i.defaultResolution) !== "keep").length;
  }, [plan, decisions]);

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-32 text-sm text-muted-foreground">
        Only the admin can use Smart Lore Ingest.
      </main>
    );
  }

  const addFiles = (incomingList: FileList | null) => {
    if (!incomingList?.length) return;
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}`));
      const next = [...prev];
      for (const f of Array.from(incomingList)) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(f);
        }
      }
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetReview = () => {
    setPlan(null);
    setSourcePayload(null);
    setDecisions({});
    setConflictModalOpen(false);
  };

  const runAnalyze = async () => {
    if (stage !== "idle") return;
    if (!files.length && directText.trim().length < 20) {
      toast.error("Add a .docx/.pdf/.txt file or write at least 20 characters of story info.");
      return;
    }
    setLastResult(null);
    try {
      setStage("reading");
      const combined = await combineSmartIngestInputs(files, directText, sourceLabel);
      if (combined.sourceText.length < 20) {
        toast.error("Add more story text (at least 20 characters) before analyzing.");
        return;
      }

      setStage("analyzing");
      const [extraction, archiveRes, eventsRes, codexEdits] = await Promise.all([
        analyze({ data: { text: combined.sourceText.slice(0, 400_000) } }),
        supabase
          .from("entities")
          .select("id, kind, name, alias, role, status, category, description, locked_fields"),
        supabase.from("timeline_events").select("id, title, era, description, series"),
        readCodexEdits(),
      ]);
      if (archiveRes.error) throw new Error("Could not load live archive entries.");
      if (eventsRes.error) throw new Error("Could not load live timeline events.");

      const nextPlan = buildSmartIngestPlan(
        extraction,
        archiveRes.data ?? [],
        eventsRes.data ?? [],
        codexEdits,
      );

      const initialDecisions: Record<string, SmartResolution> = {};
      for (const item of nextPlan.items) {
        initialDecisions[item.id] = item.defaultResolution;
      }

      setSourcePayload({ label: combined.sourceLabel, text: combined.sourceText.slice(0, 400_000) });
      setPlan(nextPlan);
      setDecisions(initialDecisions);

      if (nextPlan.items.length === 0) {
        toast.info("No grounded story facts, new entries, or events were found in that input.");
        return;
      }

      if (nextPlan.counts.conflict > 0) {
        setConflictModalOpen(true);
        toast.warning(
          `Found ${nextPlan.counts.conflict} contradiction${nextPlan.counts.conflict === 1 ? "" : "s"} or cross-UI gap${nextPlan.counts.conflict === 1 ? "" : "s"} — review them in the popup before pushing.`,
        );
      } else {
        toast.success(
          `Ready to push ${nextPlan.counts.create} new, ${nextPlan.counts.update} updates across all UIs.`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze the story input.");
    } finally {
      setStage("idle");
    }
  };

  const applyBulkConflicts = (choice: SmartResolution) => {
    setDecisions((prev) => {
      const next = { ...prev };
      for (const item of conflictItems) {
        if (item.choices.includes(choice)) next[item.id] = choice;
        else if (choice === "fill_missing" && item.choices.includes("merge")) next[item.id] = "merge";
      }
      return next;
    });
  };

  const runPush = async () => {
    if (!plan || !sourcePayload || stage !== "idle") return;
    if (pendingPushCount === 0) {
      toast.info("Every item is set to Keep existing — nothing to push.");
      return;
    }
    setStage("saving");
    try {
      const result = await pushSmart({
        data: {
          filename: sourcePayload.label,
          source_text: sourcePayload.text,
          decisions: plan.items.map((item) => ({
            itemKind: item.itemKind,
            resolution: decisions[item.id] ?? item.defaultResolution,
            targetName: item.targetName,
            ...(item.rawEntity ? { entity: item.rawEntity } : {}),
            ...(item.rawUpdate ? { update: item.rawUpdate } : {}),
            ...(item.rawEvent ? { event: item.rawEvent } : {}),
          })),
        },
      });

      await Promise.all([
        invalidateArchive(qc),
        qc.invalidateQueries({ queryKey: ["notes"] }),
        qc.invalidateQueries({ queryKey: ["timeline"] }),
        qc.invalidateQueries({ queryKey: ["app-settings", CODEX_EDITS_KEY] }),
        qc.invalidateQueries({ queryKey: ["admin"] }),
        qc.invalidateQueries({ queryKey: ["admin-conflicts"] }),
      ]);

      setLastResult(result);
      setConflictModalOpen(false);
      setPlan(null);
      setSourcePayload(null);
      setDecisions({});
      setFiles([]);
      setDirectText("");
      setSourceLabel("");

      toast.success(
        `Synced across all UIs: ${result.created} added, ${result.updated} updated, ${result.merged} merged, ${result.filledGaps} gaps filled, ${result.events} events.`,
      );
      if (result.warnings.length) {
        result.warnings.slice(0, 4).forEach((w) => toast.warning(w, { duration: 8000 }));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not push the updates.");
    } finally {
      setStage("idle");
    }
  };

  return (
    <MotionPage as="main" className="mx-auto max-w-4xl px-4 pb-28 pt-24 sm:px-5 sm:pt-28">
      <MotionSection as="header">
        <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Admin</p>
        <h1 className="mt-2 text-3xl font-medium sm:text-5xl">Smart Lore Ingest</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Add <strong>.docx</strong>, <strong>.pdf</strong>, <strong>.txt</strong> files or write
          story updates directly. Before pushing to all UIs (Classic, Nexus, Manga, Minimal &amp;
          Codex), any contradiction or cross-UI gap opens a popup so you decide what wins.
        </p>

        <div className="mt-4 rounded-xl border border-border/70 bg-card/50">
          <button
            type="button"
            onClick={() => setShowSyncInfo((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-foreground"
          >
            <span>How Codex &amp; the other UIs share data</span>
            {showSyncInfo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showSyncInfo && (
            <div className="space-y-1.5 border-t border-border/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <p>
                <strong>Main DB → Codex:</strong> Characters, descriptions, locked fields,
                abilities, orgs, series, and archive events feed into Codex live on load (and show
                a Refresh chip when updated).
              </p>
              <p>
                <strong>Codex → Main DB:</strong> Staff edits saved inside Codex write back to the
                shared database and shared <code className="text-foreground">codex_edits</code>{" "}
                layer so every style receives them.
              </p>
              <p>
                <strong>Built-in Codex canon:</strong> Codex starts from its bundled canon snapshot,
                while Smart Ingest pushes new and updated facts to both the database and{" "}
                <code className="text-foreground">codex_edits</code> so every UI updates together.
              </p>
            </div>
          )}
        </div>
      </MotionSection>

      {/* Last push confirmation */}
      {lastResult && (
        <MotionSection
          delay={0.03}
          className="mt-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm"
        >
          <div className="flex items-center gap-2 font-medium text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Push completed across all UIs</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-foreground">
            <span className="rounded-full border border-emerald-400/30 px-2.5 py-0.5">
              {lastResult.created} added
            </span>
            <span className="rounded-full border border-emerald-400/30 px-2.5 py-0.5">
              {lastResult.updated} updated
            </span>
            <span className="rounded-full border border-emerald-400/30 px-2.5 py-0.5">
              {lastResult.merged} merged
            </span>
            <span className="rounded-full border border-emerald-400/30 px-2.5 py-0.5">
              {lastResult.filledGaps} UI gaps filled
            </span>
            <span className="rounded-full border border-emerald-400/30 px-2.5 py-0.5">
              {lastResult.events} events synced
            </span>
            {lastResult.codexSynced && (
              <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-0.5 text-cyan-200">
                Codex layer updated
              </span>
            )}
            {lastResult.skipped > 0 && (
              <span className="rounded-full border border-border px-2.5 py-0.5 text-muted-foreground">
                {lastResult.skipped} kept as-is
              </span>
            )}
          </div>
        </MotionSection>
      )}

      {/* Composer */}
      <MotionSection delay={0.05} className="mt-6 grid gap-4 rounded-2xl border bg-card/70 p-4 sm:p-6">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              1. Upload documents (optional)
            </span>
            <span className="text-[11px] text-muted-foreground">.docx · .pdf · .txt · .md</span>
          </div>
          <label
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/50 p-5 text-center transition-colors hover:border-accent"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
          >
            <Upload className="h-5 w-5 text-accent" />
            <span className="text-sm font-medium">Tap to add DOCX, PDF, or text files</span>
            <span className="text-xs text-muted-foreground">
              You can combine multiple files with written notes below.
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={SMART_INGEST_ACCEPT}
              aria-label="Choose story documents"
              className="hidden"
              disabled={stage !== "idle"}
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {files.map((f, idx) => (
                <span
                  key={`${f.name}-${f.size}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs"
                >
                  <FileText className="h-3.5 w-3.5 text-accent" />
                  <span className="max-w-[180px] truncate">{f.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => removeFile(idx)}
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="smart-ingest-text"
              className="text-xs font-semibold uppercase tracking-widest text-muted-foreground"
            >
              2. Or write / paste story info directly
            </label>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {directText.trim().length.toLocaleString()} chars
            </span>
          </div>
          <textarea
            id="smart-ingest-text"
            value={directText}
            onChange={(e) => setDirectText(e.target.value)}
            disabled={stage !== "idle"}
            rows={7}
            placeholder="Write new facts, character updates, status changes, organizations, or timeline events..."
            className="w-full resize-y rounded-xl border border-input bg-background/80 p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Source label (optional)
            <input
              type="text"
              value={sourceLabel}
              onChange={(e) => setSourceLabel(e.target.value)}
              disabled={stage !== "idle"}
              placeholder="e.g., Dec 20 story update, Episode 7 notes"
              className="h-10 rounded-lg border border-input bg-background/80 px-3 text-sm font-normal text-foreground focus:border-accent focus:outline-none"
            />
          </label>
          <Button
            size="lg"
            disabled={stage !== "idle" || (!files.length && directText.trim().length < 20)}
            onClick={() => void runAnalyze()}
            className="h-10 gap-2"
          >
            {stage === "reading" ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Reading files…
              </>
            ) : stage === "analyzing" ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Checking all UIs…
              </>
            ) : (
              <>
                <GitMerge className="h-4 w-4" /> Analyze &amp; Check All UIs
              </>
            )}
          </Button>
        </div>
      </MotionSection>

      {/* Review Plan */}
      {plan && (
        <MotionSection delay={0.04} className="mt-6 grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
            <div>
              <h2 className="text-base font-semibold">Ready to push: {sourcePayload?.label}</h2>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                  <PlusCircle className="h-3 w-3" /> {plan.counts.create} new
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-sky-300">
                  <RefreshCw className="h-3 w-3" /> {plan.counts.update} update
                </span>
                {plan.counts.conflict > 0 && (
                  <button
                    type="button"
                    onClick={() => setConflictModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-200 hover:bg-amber-500/25"
                  >
                    <AlertTriangle className="h-3 w-3" /> {plan.counts.conflict} conflicts / UI gaps
                  </button>
                )}
                {plan.counts.unchanged > 0 && (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground">
                    {plan.counts.unchanged} already synced
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {conflictItems.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConflictModalOpen(true)}
                  className="gap-1.5 border-amber-400/50 text-amber-200 hover:bg-amber-500/10"
                >
                  <AlertTriangle className="h-4 w-4" />
                  Resolve ({conflictItems.length})
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={resetReview} disabled={stage === "saving"}>
                <Trash2 className="mr-1.5 h-4 w-4" /> Clear
              </Button>
              <Button
                type="button"
                onClick={() => void runPush()}
                disabled={stage !== "idle" || pendingPushCount === 0}
                className="gap-1.5"
              >
                {stage === "saving" ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" /> Pushing…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Push {pendingPushCount} to All UIs
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5">
            {plan.items.map((item) => {
              const chosen = decisions[item.id] ?? item.defaultResolution;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    item.action === "conflict"
                      ? "border-amber-400/45 bg-amber-500/5"
                      : item.action === "create"
                        ? "border-emerald-500/35 bg-card"
                        : item.action === "unchanged"
                          ? "border-border/50 bg-card/40 opacity-75"
                          : "border-border bg-card"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold">{item.label}</span>
                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                          {item.itemKind === "entity"
                            ? item.entityKind ?? "entry"
                            : item.itemKind}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            item.action === "conflict"
                              ? "bg-amber-500/20 text-amber-200"
                              : item.action === "create"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : item.action === "unchanged"
                                  ? "bg-muted text-muted-foreground"
                                  : "bg-sky-500/20 text-sky-300"
                          }`}
                        >
                          {item.action}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.incoming.summary || `Status: ${item.incoming.status ?? "updated"}`}
                      </p>
                      {item.reasons.length > 0 && (
                        <p className="mt-1 text-[11px] text-amber-200/90">
                          {item.reasons.join(" · ")}
                        </p>
                      )}
                    </div>

                    {item.choices.length > 1 && (
                      <select
                        aria-label={`Resolution for ${item.label}`}
                        value={chosen}
                        onChange={(e) =>
                          setDecisions((prev) => ({
                            ...prev,
                            [item.id]: e.target.value as SmartResolution,
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground"
                      >
                        {item.choices.map((c) => (
                          <option key={c} value={c}>
                            {RES_LABELS[c]}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </MotionSection>
      )}

      {/* Popup Conflict & Cross-UI Gap Resolver */}
      <Dialog open={conflictModalOpen} onOpenChange={setConflictModalOpen}>
        <DialogContent className="flex max-h-[88dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              Resolve Contradictions &amp; Cross-UI Gaps ({conflictItems.length})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Some incoming facts contradict what is currently saved, touch staff-locked fields, or
              exist in only one UI. Pick how each item should sync across Classic, Nexus, Manga,
              Minimal, and Codex.
            </DialogDescription>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyBulkConflicts("incoming")}
                className="h-8 text-xs"
              >
                Use incoming for all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyBulkConflicts("merge")}
                className="h-8 text-xs"
              >
                Merge all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyBulkConflicts("fill_missing")}
                className="h-8 text-xs"
              >
                Fill missing UIs
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => applyBulkConflicts("keep")}
                className="h-8 text-xs"
              >
                Keep existing
              </Button>
            </div>
          </DialogHeader>

          <div className="grid flex-1 gap-3 overflow-y-auto px-5 py-4">
            {conflictItems.map((item) => (
              <ConflictCard
                key={item.id}
                item={item}
                value={decisions[item.id] ?? item.defaultResolution}
                onChange={(val) => setDecisions((prev) => ({ ...prev, [item.id]: val }))}
              />
            ))}
          </div>

          <DialogFooter className="border-t px-5 py-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConflictModalOpen(false)}
            >
              Back to review
            </Button>
            <Button
              type="button"
              disabled={stage !== "idle" || pendingPushCount === 0}
              onClick={() => void runPush()}
              className="gap-1.5"
            >
              {stage === "saving" ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Pushing…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Save Choices &amp; Push ({pendingPushCount})
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MotionPage>
  );
}

function ConflictCard({
  item,
  value,
  onChange,
}: {
  item: SmartIngestItem;
  value: SmartResolution;
  onChange: (next: SmartResolution) => void;
}) {
  return (
    <div className="rounded-xl border border-amber-400/40 bg-card p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <b className="text-sm text-foreground">{item.label}</b>
          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
            {item.presence.archive && item.presence.codex
              ? "In Archive & Codex"
              : item.presence.archive
                ? "Archive only"
                : "Codex only"}
          </span>
        </div>
        {item.lockedFields.length > 0 && (
          <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
            Locked: {item.lockedFields.join(", ")}
          </span>
        )}
      </div>

      <ul className="mt-2 space-y-0.5 text-[11px] text-amber-200">
        {item.reasons.map((r) => (
          <li key={r}>• {r}</li>
        ))}
      </ul>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-2.5">
          <p className="font-semibold uppercase tracking-wider text-[10px] text-accent">Incoming</p>
          {item.incoming.status && (
            <p className="mt-1 font-medium text-foreground">Status: {item.incoming.status}</p>
          )}
          {item.incoming.alias && (
            <p className="mt-0.5 text-muted-foreground">Alias: {item.incoming.alias}</p>
          )}
          <p className="mt-1 line-clamp-4 leading-relaxed text-foreground/90">
            {item.incoming.summary || "—"}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background/60 p-2.5">
          <p className="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
            Archive (Other UIs)
          </p>
          {item.archiveCurrent ? (
            <>
              {item.archiveCurrent.status && (
                <p className="mt-1 font-medium text-foreground">
                  Status: {item.archiveCurrent.status}
                </p>
              )}
              <p className="mt-1 line-clamp-4 leading-relaxed text-muted-foreground">
                {item.archiveCurrent.summary || "(empty description)"}
              </p>
            </>
          ) : (
            <p className="mt-1 italic text-muted-foreground">Missing from live Archive DB</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-background/60 p-2.5">
          <p className="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
            Codex
          </p>
          {item.codexCurrent ? (
            <>
              {item.codexCurrent.status && (
                <p className="mt-1 font-medium text-foreground">
                  Status: {item.codexCurrent.status}
                </p>
              )}
              <p className="mt-1 line-clamp-4 leading-relaxed text-muted-foreground">
                {item.codexCurrent.summary || "(empty text)"}
              </p>
            </>
          ) : (
            <p className="mt-1 italic text-muted-foreground">Missing from Codex</p>
          )}
        </div>
      </div>

      {item.incoming.quote && (
        <p className="mt-2 border-l-2 border-border pl-2 text-[11px] italic text-muted-foreground">
          “{item.incoming.quote}”
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {item.choices.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-pressed={value === c}
            className={`min-h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
              value === c
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-background text-foreground hover:border-accent"
            }`}
          >
            {RES_LABELS[c]}
          </button>
        ))}
      </div>
    </div>
  );
}
