/**
 * Pure Admin Archive Audit integrity helpers shared by AdminArchiveAudit and unit tests.
 */
export function isValidImageUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

export function hasStoryText(stats: unknown): boolean {
  const rec = stats as Record<string, unknown> | null | undefined;
  const dossier = rec?.dossier as Record<string, unknown> | undefined;
  const all = dossier?.all as Record<string, unknown> | undefined;
  return typeof all?.story === "string" && all.story.trim().length > 0;
}

export function csvCell(value: unknown): string {
  const text = String(value ?? "").replace(/"/g, '""');
  return `"${text}"`;
}

export interface AuditIntegrityInput {
  entities: ReadonlyArray<{ id: string; kind: string; name: string }>;
  relations?: ReadonlyArray<{ source_id: string; target_id: string }>;
  memberships?: ReadonlyArray<{ character_id: string; group_id: string }>;
}

export interface AuditIntegrityResult {
  duplicateKeys: Set<string>;
  brokenLinkCounts: Map<string, number>;
}

/** Detects duplicate `(kind, lowercase name)` archive rows and dangling relation/membership references. */
export function computeAuditIntegrity(input: AuditIntegrityInput): AuditIntegrityResult {
  const validIds = new Set(input.entities.map((e) => e.id));
  const archiveEntities = input.entities.filter((e) => !e.id.startsWith("codex:"));

  const nameCounts = new Map<string, number>();
  for (const e of archiveEntities) {
    const key = `${e.kind}:${e.name.trim().toLowerCase()}`;
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const duplicateKeys = new Set<string>();
  for (const [k, count] of nameCounts) {
    if (count > 1) duplicateKeys.add(k);
  }

  const brokenLinkCounts = new Map<string, number>();
  for (const rel of input.relations ?? []) {
    const srcOk = validIds.has(rel.source_id);
    const tgtOk = validIds.has(rel.target_id);
    if (!tgtOk && srcOk) {
      brokenLinkCounts.set(rel.source_id, (brokenLinkCounts.get(rel.source_id) ?? 0) + 1);
    }
    if (!srcOk && tgtOk) {
      brokenLinkCounts.set(rel.target_id, (brokenLinkCounts.get(rel.target_id) ?? 0) + 1);
    }
  }
  for (const mem of input.memberships ?? []) {
    const charOk = validIds.has(mem.character_id);
    const grpOk = validIds.has(mem.group_id);
    if (!grpOk && charOk) {
      brokenLinkCounts.set(mem.character_id, (brokenLinkCounts.get(mem.character_id) ?? 0) + 1);
    }
    if (!charOk && grpOk) {
      brokenLinkCounts.set(mem.group_id, (brokenLinkCounts.get(mem.group_id) ?? 0) + 1);
    }
  }

  return { duplicateKeys, brokenLinkCounts };
}
