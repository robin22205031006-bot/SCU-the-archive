import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { filterGrounded, normalize } from "./lore-merge";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { loreExtractionPrompt, loreJsonSchema, parseLoreExtraction } from "./lore-extraction";
import {
  ALIAS_MAP,
  aliasesForCanonical,
  planLoreSync,
  type SyncInput,
  type SyncPlan,
} from "./adminLoreSync";
import { executeSyncPlan } from "./lore-sync-exec";
import type { Json } from "@/integrations/supabase/types";
import { sanitizeCodexEdits, CODEX_EDITS_KEY } from "./codex-edits";
import { codexCanon, codexCastName } from "./codex-canon";
import { inferCodexEraId } from "./smart-ingest";
import { canonicalCharacterName } from "./adminLoreSync";

const kinds = ["character", "organization", "clan", "bloodline", "faction"] as const;

/**
 * Admin check through the persisted role only. The Superadmin gets a real `admin`
 * row (signup trigger / ensureSuperadminAccess), so an unconfirmed JWT email claim
 * never grants access.
 */
async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const [{ data: banned }, { data, error }] = await Promise.all([
    supabase.rpc("is_banned", { _uid: userId }),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (banned === true || error || !data) throw new Error("Only the admin can do this.");
}

/** Load custom runtime aliases from entity_name_aliases if the table exists. */
async function loadDynamicAliases(sb: SupabaseClient<Database>): Promise<Record<string, string>> {
  try {
    const { data, error } = await sb
      .from("entity_name_aliases")
      .select("alias_norm, canonical_name");
    if (error || !data) return {};
    const out: Record<string, string> = {};
    for (const row of data) {
      if (row.alias_norm && row.canonical_name) {
        out[normalize(row.alias_norm)] = normalize(row.canonical_name);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export const analyzeLore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ text: z.string().min(20).max(400_000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [{ data: existing, error }, dynamicAliases] = await Promise.all([
      context.supabase.from("entities").select("name, kind, alias"),
      loadDynamicAliases(context.supabase),
    ]);
    if (error) throw new Error("The archive could not be loaded. Please try again.");

    const names =
      (existing ?? [])
        .map((e) => `${e.name} (${e.kind}${e.alias ? `; aliases: ${e.alias}` : ""})`)
        .join("; ") || "none";

    const aliasPairs = Object.entries({ ...ALIAS_MAP, ...dynamicAliases })
      .map(([a, c]) => `${a} -> ${c}`)
      .join(", ");

    const userText =
      `Existing archive entries: ${names}\n` +
      `Known merged aliases (always map these in updates using the existing archive entry name): ${aliasPairs}\n\n` +
      `STORY TEXT:\n${data.text}`;

    let raw: string;
    const { generateGemini, pickGeminiKey } = await import("./gemini.server");
    raw = await generateGemini(pickGeminiKey("admin"), {
      contents: [{ role: "user", parts: [{ text: userText }] }],
      config: {
        systemInstruction: loreExtractionPrompt,
        responseMimeType: "application/json",
        responseJsonSchema: loreJsonSchema,
      },
    });
    raw = raw.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
    if (!raw) throw new Error("The lore reader is busy. Nothing was saved; try again shortly.");
    try {
      return parseLoreExtraction(raw, data.text, dynamicAliases);
    } catch {
      throw new Error(
        "Gemini returned invalid lore data. Nothing was saved; analyze the PDF again.",
      );
    }
  });

const applySchema = z.object({
  filename: z.string().max(300),
  source_text: z.string().min(20).max(400_000),
  new_entities: z.array(
    z.object({
      kind: z.enum(kinds),
      name: z.string(),
      alias: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      role: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      status: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      category: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      description: z.string().optional().default(""),
      quote: z.string().optional().default(""),
    }),
  ),
  updates: z.array(
    z.object({
      existing_name: z.string(),
      new_facts: z.string().optional().default(""),
      status: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      quote: z.string().optional().default(""),
    }),
  ),
  events: z.array(
    z.object({
      title: z.string(),
      era: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      description: z.string().optional().default(""),
      quote: z.string().optional().default(""),
    }),
  ),
});

export const applyLore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => applySchema.parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    await assertAdmin(sb, context.userId);
    const src = data.filename;
    const dynamicAliases = await loadDynamicAliases(sb);
    const grounded = filterGrounded(data, data.source_text, (name) =>
      aliasesForCanonical(name, undefined, dynamicAliases),
    );
    if (
      grounded.new_entities.length !== data.new_entities.length ||
      grounded.updates.length !== data.updates.length ||
      grounded.events.length !== data.events.length
    ) {
      throw new Error("Some selected lore is no longer supported by the PDF. Analyze it again.");
    }

    const [archive, existingTimeline] = await Promise.all([
      sb.from("entities").select("id, name, alias, kind, status, category, locked_fields"),
      sb
        .from("timeline_events")
        .select("title, era, sort_order")
        .order("sort_order", { ascending: false }),
    ]);
    if (archive.error) throw new Error("The archive could not be loaded. Nothing was saved.");
    if (existingTimeline.error)
      throw new Error("The timeline could not be loaded. Nothing was saved.");

    const lastSortOrder = existingTimeline.data?.[0]?.sort_order ?? 0;
    const plan = planLoreSync(
      (archive.data ?? []).map((e) => ({ ...e, locked_fields: e.locked_fields ?? [] })),
      [
        {
          source: src,
          new_entities: grounded.new_entities,
          updates: grounded.updates,
          events: grounded.events,
        },
      ],
      lastSortOrder,
      {
        dynamicAliases,
        existingTimeline: existingTimeline.data ?? [],
      },
    );

    const summary = await executeSyncPlan(sb, plan, src);
    return {
      created: summary.created,
      updated: summary.updated,
      events: summary.events,
      warnings: summary.warnings,
    };
  });

const consolidatedEntity = z.object({
  kind: z.enum(kinds),
  name: z.string(),
  alias: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  role: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  status: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  category: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  description: z.string().optional().default(""),
  quote: z.string().optional().default(""),
  sources: z.array(z.string()).optional(),
  conflicts: z.array(z.string()).optional(),
});
const consolidatedUpdate = z.object({
  existing_name: z.string(),
  new_facts: z.string().optional().default(""),
  status: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  quote: z.string().optional().default(""),
  source: z.string().optional(),
});
const consolidatedEvent = z.object({
  title: z.string(),
  era: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  description: z.string().optional().default(""),
  quote: z.string().optional().default(""),
  sources: z.array(z.string()).optional(),
});

/**
 * Bulk-sync the consolidated lore-export JSON (entities/updates/events already
 * grounded per-file by lore-batch.mjs) through the non-destructive planLoreSync
 * planner: inserts new entities, appends lore_notes for known names, patches only
 * unlocked status/alias fields, and appends deduplicated timeline events.
 */
/** Admin-only server read of bundled lore-export JSON (moved out of public/). */
export const loadBundledLoreExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({}).parse(d ?? {}))
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const base = path.resolve(process.cwd(), "src/data/lore-export");
    const readJson = async (name: string) => {
      const target = path.resolve(base, name);
      if (!target.startsWith(base + path.sep)) throw new Error("Invalid export path.");
      const raw = await fs.readFile(target, "utf8");
      return JSON.parse(raw) as unknown[];
    };
    const [entities, updates, events] = await Promise.all([
      readJson("entities.json"),
      readJson("updates.json"),
      readJson("timeline_events.json"),
    ]);
    return { entities, updates, events };
  });

export const syncLoreExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        entities: z.array(consolidatedEntity),
        updates: z.array(consolidatedUpdate).default([]),
        events: z.array(consolidatedEvent).default([]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    await assertAdmin(sb, context.userId);

    const [archive, existingTimeline, dynamicAliases] = await Promise.all([
      sb.from("entities").select("id, name, alias, kind, status, category, locked_fields"),
      sb
        .from("timeline_events")
        .select("title, era, sort_order")
        .order("sort_order", { ascending: false }),
      loadDynamicAliases(sb),
    ]);
    if (archive.error) throw new Error("The archive could not be loaded. Nothing was saved.");
    if (existingTimeline.error)
      throw new Error("The timeline could not be loaded. Nothing was saved.");

    // Group items by PDF source so lore_notes keep their provenance.
    const groups = new Map<string, SyncInput>();
    const groupFor = (source: string) => {
      let g = groups.get(source);
      if (!g) {
        g = { source, new_entities: [], updates: [], events: [] };
        groups.set(source, g);
      }
      return g;
    };
    for (const e of data.entities) {
      groupFor((e.sources ?? []).join("; ") || "lore-export").new_entities.push({
        kind: e.kind,
        name: e.name,
        alias: e.alias,
        role: e.role,
        status: e.status,
        description: e.description,
        quote: e.quote,
        ...(e.category ? { category: e.category } : {}),
        ...(e.conflicts ? { conflicts: e.conflicts } : {}),
      });
    }
    for (const u of data.updates) {
      groupFor(u.source ?? "lore-export").updates.push({
        existing_name: u.existing_name,
        new_facts: u.new_facts,
        status: u.status,
        quote: u.quote,
      });
    }
    for (const ev of data.events) {
      groupFor((ev.sources ?? []).join("; ") || "lore-export").events.push({
        title: ev.title,
        era: ev.era,
        description: ev.description,
        quote: ev.quote,
      });
    }

    const lastSortOrder = existingTimeline.data?.[0]?.sort_order ?? 0;
    const plan = planLoreSync(
      (archive.data ?? []).map((e) => ({ ...e, locked_fields: e.locked_fields ?? [] })),
      [...groups.values()],
      lastSortOrder,
      {
        dynamicAliases,
        existingTimeline: existingTimeline.data ?? [],
      },
    );

    return executeSyncPlan(sb, plan, "lore-export batch");
  });

const smartDecisionSchema = z.object({
  itemKind: z.enum(["entity", "update", "event"]),
  resolution: z.enum(["incoming", "merge", "fill_missing", "keep"]),
  targetName: z.string().min(1).max(300),
  entity: z
    .object({
      kind: z.enum(kinds),
      name: z.string(),
      alias: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      role: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      status: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      category: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      description: z.string().optional().default(""),
      quote: z.string().optional().default(""),
    })
    .optional(),
  update: z
    .object({
      existing_name: z.string(),
      new_facts: z.string().optional().default(""),
      status: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      quote: z.string().optional().default(""),
    })
    .optional(),
  event: z
    .object({
      title: z.string(),
      era: z
        .string()
        .nullish()
        .transform((v) => v ?? null),
      description: z.string().optional().default(""),
      quote: z.string().optional().default(""),
    })
    .optional(),
});

const applySmartSchema = z.object({
  filename: z.string().max(300),
  source_text: z.string().min(20).max(400_000),
  decisions: z.array(smartDecisionSchema).max(500),
});

function appendUniqueText(existing: string | null | undefined, incoming: string): string {
  const cur = (existing ?? "").trim();
  const add = incoming.trim();
  if (!add) return cur;
  if (!cur) return add;
  if (normalize(cur).includes(normalize(add))) return cur;
  return `${cur}\n\n${add}`;
}

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

const CODEX_BASE_CAST_BY_NORM = new Map(codexCanon.cast.map((c) => [normalize(c.name), c]));
const CODEX_BASE_EV_BY_NORM = new Map(
  (codexCanon.events ?? []).map((e) => [normalize(e.title), e]),
);

export const applySmartLore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => applySmartSchema.parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    await assertAdmin(sb, context.userId);
    const dynamicAliases = await loadDynamicAliases(sb);
    const active = data.decisions.filter((d) => d.resolution !== "keep");
    const skipped = data.decisions.length - active.length;

    // Ground every non-skipped item verbatim against the source text.
    const toGroundEntities = active.flatMap((d) => (d.entity ? [d.entity] : []));
    const toGroundUpdates = active.flatMap((d) => (d.update ? [d.update] : []));
    const toGroundEvents = active.flatMap((d) => (d.event ? [d.event] : []));
    const grounded = filterGrounded(
      {
        new_entities: toGroundEntities,
        updates: toGroundUpdates,
        events: toGroundEvents,
      },
      data.source_text,
      (name) => aliasesForCanonical(name, undefined, dynamicAliases),
    );
    if (
      grounded.new_entities.length !== toGroundEntities.length ||
      grounded.updates.length !== toGroundUpdates.length ||
      grounded.events.length !== toGroundEvents.length
    ) {
      throw new Error(
        "Some selected items are no longer supported by the source text. Re-analyze and try again.",
      );
    }

    const [archiveRes, timelineRes, editsRes] = await Promise.all([
      sb
        .from("entities")
        .select("id, kind, name, alias, role, status, category, description, locked_fields"),
      sb
        .from("timeline_events")
        .select("id, title, era, description, sort_order")
        .order("sort_order", { ascending: false }),
      sb.from("app_settings").select("value").eq("key", CODEX_EDITS_KEY).maybeSingle(),
    ]);
    if (archiveRes.error) throw new Error("Could not load archive entities.");
    if (timelineRes.error) throw new Error("Could not load timeline events.");

    const entities = [...(archiveRes.data ?? [])];
    const entityByNorm = new Map<string, (typeof entities)[number]>();
    for (const e of entities) {
      entityByNorm.set(normalize(e.name), e);
      const cx = codexCastName(e.name, e.alias);
      if (cx && !entityByNorm.has(normalize(cx))) entityByNorm.set(normalize(cx), e);
    }
    const timelineEvents = [...(timelineRes.data ?? [])];
    const eventByNorm = new Map(timelineEvents.map((ev) => [normalize(ev.title), ev]));
    let nextSortOrder = (timelineEvents[0]?.sort_order ?? 0) + 1;

    // Clone shared Codex edits layer so changes propagate immediately to Codex too.
    const rawEdits = editsRes.data?.value ? asObj(editsRes.data.value) : {};
    const codexCastOv: Record<string, Record<string, unknown>> = {};
    for (const [k, v] of Object.entries(asObj(rawEdits["cast"]))) {
      codexCastOv[k] = { ...asObj(v) };
    }
    const codexNewCast: unknown[][] = Array.isArray(rawEdits["newCast"])
      ? (rawEdits["newCast"] as unknown[]).filter(Array.isArray).map((r) => [...r])
      : [];
    const codexEvOv: Record<string, Record<string, unknown>> = {};
    for (const [k, v] of Object.entries(asObj(rawEdits["ev"]))) {
      codexEvOv[k] = { ...asObj(v) };
    }
    const codexNewEv: Array<{ k: string; after?: string; ev: Record<string, unknown> }> =
      Array.isArray(rawEdits["newEv"])
        ? (rawEdits["newEv"] as Array<{ k: string; after?: string; ev: Record<string, unknown> }>)
            .filter((x) => x && typeof x.k === "string" && x.ev && typeof x.ev === "object")
            .map((x) => ({ ...x, ev: { ...x.ev } }))
        : [];

    let codexChanged = false;
    let created = 0;
    let updated = 0;
    let merged = 0;
    let filledGaps = 0;
    let eventsCount = 0;
    const warnings: string[] = [];
    const now = new Date().toISOString();

    const findEntity = (name: string, alias?: string | null) => {
      const d = entityByNorm.get(normalize(name));
      if (d) return d;
      const c = entityByNorm.get(normalize(canonicalCharacterName(name)));
      if (c) return c;
      const cx = codexCastName(name, alias ?? null);
      return cx ? entityByNorm.get(normalize(cx)) : undefined;
    };

    const upsertCodexCharacter = (params: {
      name: string;
      alias?: string | null;
      desc?: string | null;
      mode: "incoming" | "merge" | "fill_missing";
    }) => {
      const base =
        CODEX_BASE_CAST_BY_NORM.get(normalize(params.name)) ??
        CODEX_BASE_CAST_BY_NORM.get(
          normalize(codexCastName(params.name, params.alias ?? null) ?? params.name),
        );
      if (base) {
        if (params.mode === "fill_missing") return;
        const cur = codexCastOv[base.name] ?? {};
        const curTitle = typeof cur["title"] === "string" ? cur["title"] : base.codename;
        const curAbil = typeof cur["abil"] === "string" ? cur["abil"] : base.desc;
        let nextTitle = curTitle;
        let nextAbil = curAbil;
        if (params.alias?.trim() && params.mode === "incoming") {
          nextTitle = params.alias.trim().slice(0, 400);
        }
        if (params.desc?.trim()) {
          nextAbil =
            params.mode === "incoming"
              ? params.desc.trim().slice(0, 8000)
              : appendUniqueText(curAbil, params.desc).slice(0, 8000);
        }
        if (nextTitle !== curTitle || nextAbil !== curAbil) {
          codexCastOv[base.name] = {
            ...cur,
            real: typeof cur["real"] === "string" ? cur["real"] : base.realName,
            title: nextTitle,
            blood: typeof cur["blood"] === "string" ? cur["blood"] : base.bloodline,
            abil: nextAbil,
            group: typeof cur["group"] === "string" ? cur["group"] : base.group,
          };
          codexChanged = true;
        }
        return;
      }

      const idx = codexNewCast.findIndex(
        (r) => typeof r[0] === "string" && normalize(r[0]) === normalize(params.name),
      );
      if (idx >= 0) {
        if (params.mode === "fill_missing") return;
        const row = [...codexNewCast[idx]!];
        const prevTitle = typeof row[2] === "string" ? row[2] : "";
        const prevDesc = typeof row[4] === "string" ? row[4] : "";
        const nextTitle =
          params.alias?.trim() && params.mode === "incoming"
            ? params.alias.trim().slice(0, 400)
            : prevTitle || params.alias?.trim() || "";
        const nextDesc = params.desc?.trim()
          ? params.mode === "incoming"
            ? params.desc.trim().slice(0, 8000)
            : appendUniqueText(prevDesc, params.desc).slice(0, 8000)
          : prevDesc;
        if (nextTitle !== prevTitle || nextDesc !== prevDesc) {
          row[2] = nextTitle;
          row[4] = nextDesc;
          codexNewCast[idx] = row;
          codexChanged = true;
        }
      } else {
        codexNewCast.push([
          params.name.slice(0, 120),
          "",
          (params.alias ?? "").slice(0, 400),
          "",
          (params.desc ?? "").slice(0, 8000),
          "others",
        ]);
        codexChanged = true;
      }
    };

    const addLoreNote = async (entityId: string, text: string) => {
      const cleanText = text.trim();
      if (!cleanText) return;
      const { error } = await sb.from("lore_notes").insert({
        entity_id: entityId,
        text: cleanText.slice(0, 4000),
        source: data.filename,
      });
      if (error) warnings.push(`Lore note failed: ${error.message}`);
    };

    for (const d of active) {
      try {
        if (d.itemKind === "entity" && d.entity) {
          const ent = d.entity;
          const existing = findEntity(d.targetName, ent.alias) ?? findEntity(ent.name, ent.alias);
          const inCodex =
            CODEX_BASE_CAST_BY_NORM.has(normalize(d.targetName)) ||
            CODEX_BASE_CAST_BY_NORM.has(
              normalize(codexCastName(ent.name, ent.alias) ?? ent.name),
            ) ||
            codexNewCast.some(
              (r) => typeof r[0] === "string" && normalize(r[0]) === normalize(d.targetName),
            );

          if (!existing) {
            const { data: inserted, error } = await sb
              .from("entities")
              .insert({
                kind: ent.kind,
                name: d.targetName.slice(0, 160),
                alias: ent.alias,
                role: ent.role,
                status: ent.status ?? (ent.kind === "character" ? "Alive" : "Active"),
                category: ent.category,
                description: ent.description ?? "",
              })
              .select("id, kind, name, alias, role, status, category, description, locked_fields")
              .single();
            if (error || !inserted) throw error ?? new Error("Insert failed");
            entityByNorm.set(normalize(inserted.name), inserted);
            if (d.resolution === "fill_missing" && inCodex) filledGaps++;
            else created++;
            if (ent.kind === "character" && (!inCodex || d.resolution !== "fill_missing")) {
              upsertCodexCharacter({
                name: inserted.name,
                alias: ent.alias,
                desc: ent.description,
                mode: d.resolution === "merge" ? "merge" : "incoming",
              });
            }
          } else {
            if (d.resolution === "fill_missing") {
              if (ent.kind === "character" && !inCodex) {
                upsertCodexCharacter({
                  name: existing.name,
                  alias: existing.alias ?? ent.alias,
                  desc: existing.description || ent.description,
                  mode: "fill_missing",
                });
                filledGaps++;
              }
            } else {
              const locked = new Set(existing.locked_fields ?? []);
              const patch: Record<string, unknown> = { updated_at: now };
              if (d.resolution === "incoming") {
                if (ent.alias) {
                  patch["alias"] = ent.alias;
                  locked.add("alias");
                }
                if (ent.role) {
                  patch["role"] = ent.role;
                  locked.add("role");
                }
                if (ent.status) {
                  patch["status"] = ent.status;
                  locked.add("status");
                }
                if (ent.category) patch["category"] = ent.category;
                if (ent.description) {
                  patch["description"] = ent.description;
                  locked.add("description");
                }
                patch["locked_fields"] = [...locked];
                updated++;
              } else {
                if (!existing.alias && ent.alias) patch["alias"] = ent.alias;
                if (!existing.role && ent.role) patch["role"] = ent.role;
                if (ent.description) {
                  patch["description"] = appendUniqueText(existing.description, ent.description);
                }
                merged++;
              }
              const { error } = await sb
                .from("entities")
                .update(patch as never)
                .eq("id", existing.id);
              if (error) throw error;
              if (ent.description) await addLoreNote(existing.id, ent.description);
              if (ent.kind === "character") {
                upsertCodexCharacter({
                  name: existing.name,
                  alias:
                    typeof patch["alias"] === "string" ? (patch["alias"] as string) : ent.alias,
                  desc:
                    typeof patch["description"] === "string"
                      ? (patch["description"] as string)
                      : ent.description,
                  mode: d.resolution === "incoming" ? "incoming" : "merge",
                });
              }
            }
          }
        } else if (d.itemKind === "update" && d.update) {
          const upd = d.update;
          const existing = findEntity(d.targetName) ?? findEntity(upd.existing_name);
          const inCodex =
            CODEX_BASE_CAST_BY_NORM.has(normalize(d.targetName)) ||
            CODEX_BASE_CAST_BY_NORM.has(
              normalize(codexCastName(upd.existing_name) ?? upd.existing_name),
            ) ||
            codexNewCast.some(
              (r) => typeof r[0] === "string" && normalize(r[0]) === normalize(d.targetName),
            );

          if (!existing) {
            const { data: inserted, error } = await sb
              .from("entities")
              .insert({
                kind: "character",
                name: d.targetName.slice(0, 160),
                status: upd.status ?? "Alive",
                description: upd.new_facts ?? "",
              })
              .select("id, kind, name, alias, role, status, category, description, locked_fields")
              .single();
            if (error || !inserted) throw error ?? new Error("Insert failed");
            entityByNorm.set(normalize(inserted.name), inserted);
            if (d.resolution === "fill_missing" && inCodex) filledGaps++;
            else created++;
            upsertCodexCharacter({
              name: inserted.name,
              desc: upd.new_facts,
              mode: "incoming",
            });
          } else {
            if (d.resolution === "fill_missing") {
              if (!inCodex) {
                upsertCodexCharacter({
                  name: existing.name,
                  alias: existing.alias,
                  desc: existing.description || upd.new_facts,
                  mode: "fill_missing",
                });
                filledGaps++;
              }
            } else {
              const locked = new Set(existing.locked_fields ?? []);
              const patch: Record<string, unknown> = { updated_at: now };
              if (upd.status) {
                if (d.resolution === "incoming") {
                  patch["status"] = upd.status;
                  locked.add("status");
                } else if (!locked.has("status") && upd.status !== existing.status) {
                  patch["status"] = upd.status;
                }
              }
              if (upd.new_facts.trim()) {
                patch["description"] =
                  d.resolution === "incoming"
                    ? appendUniqueText(existing.description, upd.new_facts)
                    : appendUniqueText(existing.description, upd.new_facts);
                if (d.resolution === "incoming" && locked.has("description")) {
                  locked.add("description");
                }
              }
              patch["locked_fields"] = [...locked];
              const { error } = await sb
                .from("entities")
                .update(patch as never)
                .eq("id", existing.id);
              if (error) throw error;
              if (upd.new_facts.trim()) await addLoreNote(existing.id, upd.new_facts);
              if (d.resolution === "incoming") updated++;
              else merged++;
              if (existing.kind === "character") {
                upsertCodexCharacter({
                  name: existing.name,
                  desc: upd.new_facts,
                  mode: "merge",
                });
              }
            }
          }
        } else if (d.itemKind === "event" && d.event) {
          const ev = d.event;
          const evKey = normalize(ev.title);
          const archEv = eventByNorm.get(evKey);
          const baseCodexEv = CODEX_BASE_EV_BY_NORM.get(evKey);
          const newCodexIdx = codexNewEv.findIndex(
            (n) => typeof n.ev["t"] === "string" && normalize(n.ev["t"]) === evKey,
          );
          const inCodex = Boolean(baseCodexEv) || newCodexIdx >= 0;

          if (!archEv) {
            const { data: insertedEv, error } = await sb
              .from("timeline_events")
              .insert({
                title: ev.title.slice(0, 240),
                era: ev.era,
                description: ev.description ?? "",
                sort_order: nextSortOrder++,
                source: data.filename,
              })
              .select("id, title, era, description, sort_order")
              .single();
            if (error || !insertedEv) throw error ?? new Error("Event insert failed");
            eventByNorm.set(evKey, insertedEv);
            if (d.resolution === "fill_missing" && inCodex) filledGaps++;
            else eventsCount++;
          } else if (d.resolution !== "fill_missing" && ev.description.trim()) {
            const nextDesc =
              d.resolution === "incoming"
                ? ev.description.trim()
                : appendUniqueText(archEv.description, ev.description);
            const { error } = await sb
              .from("timeline_events")
              .update({ description: nextDesc, era: ev.era ?? archEv.era })
              .eq("id", archEv.id);
            if (error) throw error;
            eventsCount++;
          }

          if (!inCodex) {
            codexNewEv.push({
              k: `si${Date.now().toString(36)}${codexNewEv.length}`,
              ev: {
                e: inferCodexEraId(ev.era),
                y: ev.era || "",
                t: ev.title.slice(0, 240),
                x: (ev.description || "Added via Smart Ingest.").slice(0, 4000),
                w: [],
                s: "u",
              },
            });
            codexChanged = true;
          } else if (d.resolution !== "fill_missing" && ev.description.trim()) {
            if (baseCodexEv) {
              const cur = codexEvOv[baseCodexEv.title] ?? {};
              const curText = typeof cur["x"] === "string" ? cur["x"] : baseCodexEv.text;
              codexEvOv[baseCodexEv.title] = {
                ...cur,
                x:
                  d.resolution === "incoming"
                    ? ev.description.trim().slice(0, 4000)
                    : appendUniqueText(curText, ev.description).slice(0, 4000),
              };
              codexChanged = true;
            } else if (newCodexIdx >= 0) {
              const target = codexNewEv[newCodexIdx]!;
              const curText = typeof target.ev["x"] === "string" ? target.ev["x"] : "";
              target.ev["x"] =
                d.resolution === "incoming"
                  ? ev.description.trim().slice(0, 4000)
                  : appendUniqueText(curText, ev.description).slice(0, 4000);
              codexChanged = true;
            }
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        warnings.push(`${d.targetName}: ${msg}`);
      }
    }

    let codexSynced = false;
    if (codexChanged) {
      try {
        const mergedEdits = sanitizeCodexEdits({
          ...rawEdits,
          cast: codexCastOv,
          newCast: codexNewCast,
          ev: codexEvOv,
          newEv: codexNewEv,
        });
        const { error } = await sb.from("app_settings").upsert({
          key: CODEX_EDITS_KEY,
          value: mergedEdits as unknown as NonNullable<Json>,
          updated_at: now,
        });
        if (error) throw error;
        codexSynced = true;
      } catch (err) {
        warnings.push(
          `Codex sync layer update failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return {
      created,
      updated,
      merged,
      filledGaps,
      events: eventsCount,
      codexSynced,
      skipped,
      warnings,
    };
  });
