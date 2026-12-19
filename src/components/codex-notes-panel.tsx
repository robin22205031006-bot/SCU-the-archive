import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useIsStaff } from "@/hooks/use-admin";
import { invalidateArchive } from "@/lib/archive-sync";
import { codexEditsQuery, saveCodexEdits } from "@/lib/codex-edits";
import { codexCastName } from "@/lib/codex-canon";

interface DeathEntry {
  event?: string;
  when?: string;
  note?: string;
}

type CodexVariant = "classic" | "minimal" | "nexus" | "manga";

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function formatEntry(v: unknown): { label: string; detail: string } | null {
  if (!v) return null;
  if (typeof v === "string" && v.trim()) return { label: v.trim(), detail: "" };
  if (typeof v === "object" && !Array.isArray(v)) {
    const o = v as DeathEntry;
    const parts = [o.event, o.when, o.note].filter(
      (x): x is string => typeof x === "string" && x.trim().length > 0,
    );
    if (parts.length) return { label: parts[0], detail: parts.slice(1).join(" · ") };
  }
  return null;
}

function rawEntryText(v: unknown): string {
  const f = formatEntry(v);
  if (!f) return "";
  return f.detail ? `${f.label} — ${f.detail}` : f.label;
}

/**
 * Displays (and for staff, edits) Codex-recorded character notes (season deaths/returns,
 * custom codenames, and quotes) from app_settings `codex_edits` in every non-Codex UI style,
 * keeping each style's own look and saving back to the same shared store Codex reads.
 */
export function CodexNotesPanel({
  entity,
  variant = "classic",
}: {
  entity: { name: string; alias?: string | null };
  variant?: CodexVariant;
}) {
  const staff = useIsStaff();
  const qc = useQueryClient();
  const { data: edits } = useQuery(codexEditsQuery);

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codenameDraft, setCodenameDraft] = useState("");
  const [deathDraft, setDeathDraft] = useState("");
  const [returnDraft, setReturnDraft] = useState("");
  const [quotesDraft, setQuotesDraft] = useState("");

  const castName = codexCastName(entity.name, entity.alias ?? null) ?? entity.name;
  const keys = [entity.name, castName].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const deaths = asRecord(edits?.deaths);
  const returns = asRecord(edits?.returns);
  const cn = asRecord(edits?.cn);
  const quotes = asRecord(edits?.q);

  let deathInfo: { label: string; detail: string } | null = null;
  let returnInfo: { label: string; detail: string } | null = null;
  const codenames: string[] = [];
  const quoteList: string[] = [];

  for (const k of keys) {
    if (!deathInfo) deathInfo = formatEntry(deaths[k]);
    if (!returnInfo) returnInfo = formatEntry(returns[k]);
    const c = cn[k];
    if (typeof c === "string" && c.trim() && !codenames.includes(c.trim()))
      codenames.push(c.trim());
    const qv = quotes[k];
    if (typeof qv === "string" && qv.trim() && !quoteList.includes(qv.trim()))
      quoteList.push(qv.trim());
    else if (Array.isArray(qv)) {
      for (const item of qv) {
        if (typeof item === "string" && item.trim() && !quoteList.includes(item.trim()))
          quoteList.push(item.trim());
      }
    }
  }

  const hasContent = Boolean(
    deathInfo || returnInfo || codenames.length > 0 || quoteList.length > 0,
  );
  if (!hasContent && !staff) return null;

  const openEditor = () => {
    setCodenameDraft(codenames[0] ?? "");
    setDeathDraft(rawEntryText(deaths[castName] ?? deaths[entity.name]));
    setReturnDraft(rawEntryText(returns[castName] ?? returns[entity.name]));
    setQuotesDraft(quoteList.join("\n"));
    setEditing(true);
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const base = asRecord(edits);
      const nextCn = { ...asRecord(base["cn"]) };
      const nextDeaths = { ...asRecord(base["deaths"]) };
      const nextReturns = { ...asRecord(base["returns"]) };
      const nextQ = { ...asRecord(base["q"]) };

      // Write under the canonical Codex cast name and remove stale duplicate key if different
      for (const k of keys) {
        if (k !== castName) {
          delete nextCn[k];
          delete nextDeaths[k];
          delete nextReturns[k];
          delete nextQ[k];
        }
      }

      const cTrim = codenameDraft.trim();
      if (cTrim) nextCn[castName] = cTrim;
      else delete nextCn[castName];

      const dTrim = deathDraft.trim();
      if (dTrim) nextDeaths[castName] = { note: dTrim };
      else delete nextDeaths[castName];

      const rTrim = returnDraft.trim();
      if (rTrim) nextReturns[castName] = { note: rTrim };
      else delete nextReturns[castName];

      const qLines = quotesDraft
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (qLines.length === 1) nextQ[castName] = qLines[0];
      else if (qLines.length > 1) nextQ[castName] = qLines;
      else delete nextQ[castName];

      const stored = await saveCodexEdits({
        ...base,
        cn: nextCn,
        deaths: nextDeaths,
        returns: nextReturns,
        q: nextQ,
      });
      qc.setQueryData(codexEditsQuery.queryKey, stored);
      await invalidateArchive(qc);
      setEditing(false);
      toast.success("Codex records saved for every UI.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save Codex records.");
    } finally {
      setBusy(false);
    }
  };

  const wrap =
    variant === "manga"
      ? "mt-4 border-2 border-foreground bg-card p-3 space-y-2"
      : variant === "nexus"
        ? "mt-4 rounded-xl border border-accent/25 bg-accent/5 p-3.5 space-y-2"
        : variant === "minimal"
          ? "mt-4 border-t border-border pt-3 space-y-2"
          : "mt-4 rounded-xl border border-border/70 bg-secondary/20 p-3.5 space-y-2";

  const heading =
    variant === "manga"
      ? "font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-foreground"
      : "text-[10px] font-semibold uppercase tracking-[0.22em] text-accent";

  const inputCls =
    "w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground";

  return (
    <div className={wrap} data-spoiler="char">
      <div className="flex items-center justify-between gap-2">
        <p className={heading}>Codex records</p>
        {staff && !editing && (
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
          >
            {hasContent ? <Pencil className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            {hasContent ? "Edit" : "Add record"}
          </button>
        )}
      </div>

      {editing ? (
        <div className="grid gap-2 pt-1">
          <label className="grid gap-1 text-[11px]">
            <span className="text-muted-foreground">Codename</span>
            <input
              className={inputCls}
              value={codenameDraft}
              onChange={(e) => setCodenameDraft(e.target.value)}
              placeholder="Optional codename"
            />
          </label>
          <label className="grid gap-1 text-[11px]">
            <span className="text-muted-foreground">Fallen / death note</span>
            <input
              className={inputCls}
              value={deathDraft}
              onChange={(e) => setDeathDraft(e.target.value)}
              placeholder="e.g. Sentinels S4 — sacrificed holding the gate"
            />
          </label>
          <label className="grid gap-1 text-[11px]">
            <span className="text-muted-foreground">Returned note</span>
            <input
              className={inputCls}
              value={returnDraft}
              onChange={(e) => setReturnDraft(e.target.value)}
              placeholder="Optional return event"
            />
          </label>
          <label className="grid gap-1 text-[11px]">
            <span className="text-muted-foreground">Quotes (one per line)</span>
            <textarea
              className={`${inputCls} min-h-16`}
              value={quotesDraft}
              onChange={(e) => setQuotesDraft(e.target.value)}
              placeholder="One quote per line"
            />
          </label>
          <div className="flex flex-wrap justify-end gap-1.5 pt-1">
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setEditing(false)}
              className="h-7 px-2.5 text-xs"
            >
              <X className="mr-1 h-3 w-3" /> Cancel
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => void handleSave()}
              className="h-7 px-2.5 text-xs"
            >
              <Save className="mr-1 h-3 w-3" /> {busy ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      ) : hasContent ? (
        <>
          {codenames.length > 0 && (
            <p className="text-xs text-foreground/85">
              <span className="font-semibold text-muted-foreground">Codename: </span>
              {codenames.join(" · ")}
            </p>
          )}
          {deathInfo && (
            <p className="text-xs text-foreground/85">
              <span className="font-semibold text-destructive">Fallen: </span>
              {deathInfo.label}
              {deathInfo.detail ? ` — ${deathInfo.detail}` : ""}
            </p>
          )}
          {returnInfo && (
            <p className="text-xs text-foreground/85">
              <span className="font-semibold text-emerald-500">Returned: </span>
              {returnInfo.label}
              {returnInfo.detail ? ` — ${returnInfo.detail}` : ""}
            </p>
          )}
          {quoteList.map((qt, i) => (
            <blockquote
              key={i}
              className="border-l-2 border-accent/60 pl-2.5 text-xs italic text-foreground/80"
            >
              “{qt}”
            </blockquote>
          ))}
        </>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          No Codex notes yet. Add a codename, death, return, or quote for every UI.
        </p>
      )}
    </div>
  );
}
