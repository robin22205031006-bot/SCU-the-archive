import { NexusExplorer } from "@/components/nexus-explorer";
import { useUiStyle } from "@/lib/ui-style";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Database, Download, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-admin";
import { embedVaultTexts } from "@/lib/pdf-vault.functions";
import { analyzeLore, applyLore } from "@/lib/ingest.functions";
import { ingestAdminPdf } from "@/controllers/adminController.js";
import { invalidateArchive } from "@/lib/archive-sync";
import { chunkText } from "@/lib/pdf-chunks";
import { parsePdf } from "@/utils/pdfParser";
import { sfx } from "@/lib/scu-audio";
import { ListSkeleton } from "@/components/route-skeleton";
import type { Tables } from "@/integrations/supabase/types";
import { useIsManga } from "@/hooks/use-ui-mode";
import { MangaChapterBanner, MangaThoughtBox } from "@/components/manga-primitives";
import { MotionCard, MotionPage, MotionSection } from "@/components/app-motion";

type PdfVaultDoc = Tables<"pdf_vault">;

export const Route = createFileRoute("/_authenticated/vault")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "PDF Vault — Sentinels Cinematic Universe" },
      { name: "description", content: "Scripts, lore books and documents from the SCU archive." },
      { property: "og:title", content: "PDF Vault — SCU" },
      {
        property: "og:description",
        content: "Scripts, lore books and documents from the SCU archive.",
      },
    ],
  }),
  component: Vault,
});

const EMBED_BATCH = 20;

function Vault() {
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["vault"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vault_documents")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [downloadable, setDownloadable] = useState(true);
  const [busy, setBusy] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const analyze = useServerFn(analyzeLore);
  const applyFn = useServerFn(applyLore);

  // ---- RAG vault state ----
  const embed = useServerFn(embedVaultTexts);
  const [ragFile, setRagFile] = useState<File | null>(null);
  const [ragBusy, setRagBusy] = useState(false);
  const [ragProgress, setRagProgress] = useState("");
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "vault"; id: string; path: string; label: string }
    | { kind: "rag"; doc: PdfVaultDoc }
    | null
  >(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const { data: ragDocs } = useQuery({
    queryKey: ["pdf-vault"],
    enabled: isAdmin,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pdf_vault")
        .select("*")
        .order("uploaded_at", { ascending: false });
      if (error) {
        if (/pdf_vault|schema cache|does not exist/i.test(error.message))
          return [] as PdfVaultDoc[];
        throw error;
      }
      return data ?? [];
    },
  });

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    const path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const up = await supabase.storage
      .from("vault")
      .upload(path, file, { contentType: file.type || "application/pdf" });
    if (up.error) {
      setBusy(false);
      toast.error(up.error.message);
      return;
    }
    const { error } = await supabase.from("vault_documents").insert({
      title: title.trim() || file.name,
      file_path: path,
      is_public: isPublic,
      downloadable,
    });
    setBusy(false);
    if (error) {
      await supabase.storage.from("vault").remove([path]);
      toast.error(error.message);
      return;
    }
    const uploaded = file;
    setFile(null);
    setTitle("");
    qc.invalidateQueries({ queryKey: ["vault"] });
    qc.invalidateQueries({ queryKey: ["search-index"] });
    toast.success("Uploaded");
    if (autoSync && uploaded) {
      // Read the PDF and sync its lore into the archive; name merging rules
      // (alias map + database guard) apply automatically during the write.
      const t = toast.loading("Reading PDF and syncing lore…");
      try {
        const r = await ingestAdminPdf(uploaded, {
          analyze,
          apply: applyFn,
          onStage: () => {},
          refresh: async () => {
            await invalidateArchive(qc);
            await Promise.all([
              qc.invalidateQueries({ queryKey: ["notes"] }),
              qc.invalidateQueries({ queryKey: ["timeline"] }),
            ]);
          },
        });
        toast.success(`Synced: ${r.created} added, ${r.updated} updated, ${r.events} events`, {
          id: t,
        });
        const warns = ("warnings" in r && Array.isArray(r.warnings) ? r.warnings : []) as string[];
        if (warns.length) {
          warns.slice(0, 5).forEach((w) => toast.warning(w, { duration: 8000 }));
          if (warns.length > 5)
            toast.warning(`…and ${warns.length - 5} more merge notices`, { duration: 8000 });
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Lore sync failed", { id: t });
      }
    }
  };

  /** Extract -> chunk -> embed -> store, so the AI Box can cite this PDF. */
  const indexForAi = async () => {
    if (!ragFile || ragBusy) return;
    setRagBusy(true);
    try {
      setRagProgress("Extracting text…");
      const text = await parsePdf(ragFile);
      const chunks = chunkText(text);
      if (!chunks.length) throw new Error("No usable text chunks found in this PDF.");

      const storagePath = `rag/${crypto.randomUUID()}-${ragFile.name.replace(/[^\w.-]/g, "_")}`;
      const { data: auth } = await supabase.auth.getUser();
      const { data: doc, error: docErr } = await supabase
        .from("pdf_vault")
        .insert({
          file_name: ragFile.name,
          storage_path: storagePath,
          uploaded_by: auth.user?.id ?? null,
          status: "processing",
          chunk_count: 0,
        })
        .select("id")
        .single();
      if (docErr || !doc) throw new Error(docErr?.message ?? "Could not register the document.");

      // Best-effort file archival into the existing vault bucket.
      const up = await supabase.storage
        .from("vault")
        .upload(storagePath, ragFile, { contentType: "application/pdf" });
      if (up.error) console.warn("[pdf-vault] storage upload failed:", up.error.message);

      for (let i = 0; i < chunks.length; i += EMBED_BATCH) {
        const batch = chunks.slice(i, i + EMBED_BATCH);
        setRagProgress(
          `Embedding chunks ${i + 1}–${Math.min(i + EMBED_BATCH, chunks.length)} of ${chunks.length}…`,
        );
        const { embeddings } = await embed({ data: { texts: batch } });
        const rows = batch.map((content_text, j) => ({
          pdf_id: doc.id,
          chunk_index: i + j,
          content_text,
          embedding: `[${(embeddings[j] ?? []).join(",")}]`,
        }));
        const { error: chunkErr } = await supabase.from("pdf_chunks").insert(rows);
        if (chunkErr) throw new Error(`Chunk insert failed: ${chunkErr.message}`);
      }

      await supabase
        .from("pdf_vault")
        .update({ status: "ready", chunk_count: chunks.length })
        .eq("id", doc.id);
      sfx.add();
      toast.success(`Indexed ${ragFile.name} — ${chunks.length} chunks ready for the AI Box.`);
      setRagFile(null);
      qc.invalidateQueries({ queryKey: ["pdf-vault"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Indexing failed");
    } finally {
      setRagBusy(false);
      setRagProgress("");
    }
  };

  const deleteRagDoc = async (d: PdfVaultDoc) => {
    if (!isAdmin) return false;
    await supabase.storage.from("vault").remove([d.storage_path]);
    const { error } = await supabase.from("pdf_vault").delete().eq("id", d.id);
    if (error) {
      toast.error(error.message);
      return false;
    }
    sfx.remove();
    qc.invalidateQueries({ queryKey: ["pdf-vault"] });
    return true;
  };

  const open = async (path: string) => {
    const { data: s, error } = await supabase.storage.from("vault").createSignedUrl(path, 600);
    if (error || !s) {
      toast.error("This document isn't available for download.");
      return;
    }
    window.open(s.signedUrl, "_blank", "noopener");
  };

  const toggle = async (id: string, patch: { is_public?: boolean; downloadable?: boolean }) => {
    const { error } = await supabase.from("vault_documents").update(patch).eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["vault"] });
  };

  const del = async (id: string, path: string) => {
    if (!isAdmin) return false;
    const removal = await supabase.storage.from("vault").remove([path]);
    if (removal.error) {
      toast.error(removal.error.message);
      return false;
    }
    const { error } = await supabase.from("vault_documents").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return false;
    }
    sfx.remove();
    qc.invalidateQueries({ queryKey: ["vault"] });
    qc.invalidateQueries({ queryKey: ["search-index"] });
    return true;
  };

  const confirmDelete = async () => {
    if (!isAdmin || !pendingDelete || deletingBusy) return;
    setDeletingBusy(true);
    try {
      const ok =
        pendingDelete.kind === "rag"
          ? await deleteRagDoc(pendingDelete.doc)
          : await del(pendingDelete.id, pendingDelete.path);
      if (ok) setPendingDelete(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <MotionPage
      as="main"
      className={`mx-auto max-w-3xl px-4 pb-24 sm:px-5 ${isManga ? "pt-6" : "pt-28"}`}
    >
      <MotionSection as="header">
        {isManga ? (
          <MangaChapterBanner
            chapter="CH. 10 // PDF VAULT"
            jp="原典資料室"
            title="PDF Vault"
            subtitle="Official canon manuscripts, scripts, and indexed source folios."
            stamp="原典"
          />
        ) : (
          <div className="mb-8">
            <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Archive</p>
            <h1 className="mt-2 text-5xl font-medium glow-text">PDF Vault</h1>
          </div>
        )}
      </MotionSection>

      {isAdmin && (
        <MotionSection
          as="section"
          delay={0.04}
          className={
            isManga
              ? "manga-panel mb-8 grid gap-3 border-[3px] border-foreground bg-card p-5"
              : "glass mb-8 grid gap-3 rounded-2xl p-5"
          }
        >
          <Input
            placeholder="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            type="file"
            accept="application/pdf"
            aria-label="PDF to upload"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <Label className="flex items-center gap-2">
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
              Visible to members
            </Label>
            <Label className="flex items-center gap-2">
              <Switch checked={downloadable} onCheckedChange={setDownloadable} />
              Downloadable
            </Label>
            <Label className="flex items-center gap-2">
              <Switch checked={autoSync} onCheckedChange={setAutoSync} />
              Read &amp; sync lore
            </Label>
            <Button className="ml-auto" size="sm" disabled={!file || busy} onClick={upload}>
              <Upload className="h-4 w-4" />
              {busy ? "Uploading…" : "Upload"}
            </Button>
          </div>
        </MotionSection>
      )}

      {isAdmin && (
        <MotionSection
          as="section"
          delay={0.06}
          className={
            isManga
              ? "manga-panel mb-8 border-[3px] border-foreground bg-card p-5"
              : "glass mb-8 rounded-2xl border border-accent/20 p-5"
          }
        >
          <div className="mb-1 flex items-center gap-2">
            <Database className={`h-4 w-4 ${isManga ? "text-[#b91c1c]" : "text-accent"}`} />
            <h2 className="text-lg font-medium">AI knowledge index</h2>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Index a PDF for the AI Box: text is extracted, chunked, embedded, and cited as an
            official SCU source.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="file"
              accept="application/pdf"
              aria-label="PDF to index for the AI Box"
              className="max-w-xs"
              disabled={ragBusy}
              onChange={(e) => setRagFile(e.target.files?.[0] ?? null)}
            />
            <Button size="sm" disabled={!ragFile || ragBusy} onClick={() => void indexForAi()}>
              {ragBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
              {ragBusy ? "Indexing…" : "Index for AI"}
            </Button>
          </div>
          {ragProgress && <p className="mt-2 text-xs text-muted-foreground">{ragProgress}</p>}

          {(ragDocs?.length ?? 0) > 0 && (
            <ul className="mt-4 grid gap-2">
              {ragDocs!.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-2 text-sm"
                >
                  <FileText className="h-4 w-4 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1 truncate">{d.file_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {d.status === "ready" ? `${d.chunk_count} chunks` : d.status}
                  </span>
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete index"
                      onClick={() => setPendingDelete({ kind: "rag", doc: d })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </MotionSection>
      )}

      {nexus ? (
        <NexusExplorer
          label="Documents"
          loading={isLoading}
          records={(data ?? []).map((d) => ({
            id: d.id,
            title: d.title,
            group: isAdmin ? (d.is_public ? "Published" : "Private") : "Documents",
            icon: <FileText className="h-5 w-5" />,
            document: d,
          }))}
          renderDetail={({ document: d }) => (
            <div className="grid gap-5">
              <FileText className="h-12 w-12 text-accent" />
              <h2 className="break-words text-2xl">{d.title}</h2>
              {isAdmin && (
                <div className="grid gap-3">
                  <Label className="flex items-center gap-3">
                    <Switch
                      checked={d.is_public}
                      onCheckedChange={(v) => toggle(d.id, { is_public: v })}
                    />{" "}
                    Visible to members
                  </Label>
                  <Label className="flex items-center gap-3">
                    <Switch
                      checked={d.downloadable}
                      onCheckedChange={(v) => toggle(d.id, { downloadable: v })}
                    />{" "}
                    Downloadable
                  </Label>
                </div>
              )}
              <div className="flex gap-2">
                {(isAdmin || d.downloadable) && (
                  <Button onClick={() => open(d.file_path)}>
                    <Download className="h-4 w-4" /> Download
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    variant="ghost"
                    aria-label="Delete document"
                    onClick={() =>
                      setPendingDelete({
                        kind: "vault",
                        id: d.id,
                        path: d.file_path,
                        label: d.title,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}
        />
      ) : isLoading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        isManga ? (
          <MangaThoughtBox label="VAULT EMPTY">No documents in the vault yet.</MangaThoughtBox>
        ) : (
          <p className="text-muted-foreground">No documents in the vault yet.</p>
        )
      ) : (
        <ul className="grid gap-3">
          {data.map((d, idx) => (
            <li key={d.id}>
              <MotionCard
                index={idx}
                className={
                  isManga
                    ? "manga-panel flex items-center gap-3 border-2 border-foreground bg-card p-4 shadow-[4px_4px_0_var(--foreground)]"
                    : "glass flex items-center gap-3 rounded-xl p-4"
                }
              >
                {isManga ? (
                  <span className="border-2 border-foreground bg-foreground px-2 py-0.5 font-mono text-[10px] font-bold text-background">
                    FOLIO {String(idx + 1).padStart(2, "0")}
                  </span>
                ) : (
                  <FileText className="h-5 w-5 shrink-0 text-accent" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate ${
                      isManga ? "font-display text-xl uppercase tracking-wide" : "font-medium"
                    }`}
                  >
                    {d.title}
                  </p>
                  {isAdmin && (
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      {d.is_public ? "Visible" : "Hidden"} ·{" "}
                      {d.downloadable ? "Downloadable" : "View locked"}
                    </p>
                  )}
                </div>
                {isAdmin && (
                  <>
                    <Switch
                      aria-label="Visible"
                      checked={d.is_public}
                      onCheckedChange={(v) => toggle(d.id, { is_public: v })}
                    />
                    <Switch
                      aria-label="Downloadable"
                      checked={d.downloadable}
                      onCheckedChange={(v) => toggle(d.id, { downloadable: v })}
                    />
                  </>
                )}
                {(isAdmin || d.downloadable) && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Download"
                    onClick={() => open(d.file_path)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete"
                    onClick={() =>
                      setPendingDelete({
                        kind: "vault",
                        id: d.id,
                        path: d.file_path,
                        label: d.title,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </MotionCard>
            </li>
          ))}
        </ul>
      )}
      <DeleteConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={
          pendingDelete?.kind === "rag"
            ? `Delete AI index for "${pendingDelete.doc.file_name}"?`
            : `Delete "${pendingDelete?.label ?? "document"}"?`
        }
        description={
          pendingDelete?.kind === "rag"
            ? "This permanently removes the indexed PDF and its AI knowledge chunks from the archive."
            : "This permanently deletes the PDF file and its vault record."
        }
        busy={deletingBusy}
        onConfirm={confirmDelete}
      />
    </MotionPage>
  );
}
