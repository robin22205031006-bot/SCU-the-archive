import { supabase } from "@/integrations/supabase/client";
import { normalize } from "./lore-merge";
import { canonicalCharacterName } from "./adminLoreSync";
import { canonOnlyCharacterById, isCanonOnlyId } from "./story-dataset";
import { CANON_ORG_PREFIX, canonOnlyOrgById } from "./codex-orgs";
import { readCodexEdits } from "./codex-edits";

/**
 * Canon characters/orgs with no archive row yet are shown in every style with a `codex:` id.
 * The first staff edit to one creates its archive row (a checked, RLS-protected insert with the
 * canon text), so the edit is stored in the one place every style reads. Returns the real id.
 */
export async function ensureArchiveCard(id: string): Promise<string> {
  if (!isCanonOnlyId(id)) return id;
  if (id.startsWith(CANON_ORG_PREFIX)) {
    const edits = await readCodexEdits();
    const org = canonOnlyOrgById(id, edits);
    if (!org) throw new Error("This organization is not in the archive.");
    const { data: existing, error: readError } = await supabase
      .from("entities")
      .select("id,name,kind")
      .in("kind", ["organization", "clan", "bloodline", "faction"]);
    if (readError) throw readError;
    const hit = (existing ?? []).find((e) => normalize(e.name) === normalize(org.name));
    if (hit) return hit.id;
    const { data, error } = await supabase
      .from("entities")
      .insert({
        kind: org.kind,
        name: org.name,
        alias: org.alias,
        role: org.role,
        status: org.status ?? "Active",
        description: org.description,
      })
      .select("id")
      .single();
    if (error) throw error;
    return (data as { id: string }).id;
  }
  const canon = canonOnlyCharacterById(id);
  if (!canon) throw new Error("This entry is not in the archive.");
  // A card may exist already (made elsewhere since this page loaded): reuse it, never duplicate.
  const { data: existing, error: readError } = await supabase
    .from("entities")
    .select("id,name")
    .eq("kind", "character");
  if (readError) throw readError;
  const want = canonicalCharacterName(canon.name);
  const hit = (existing ?? []).find(
    (e) => normalize(e.name) === normalize(canon.name) || canonicalCharacterName(e.name) === want,
  );
  if (hit) return hit.id;
  const { data, error } = await supabase
    .from("entities")
    .insert({
      kind: "character",
      name: canon.name,
      alias: canon.alias,
      role: canon.role,
      status: canon.status,
      description: canon.description,
      abilities: canon.abilities,
      stats: canon.stats,
    })
    .select("id")
    .single();
  if (error) throw error;
  return (data as { id: string }).id;
}
