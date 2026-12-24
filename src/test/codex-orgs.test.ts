import { describe, expect, it } from "vitest";
import {
  canonOrgId,
  hydrateGroupWithCodex,
  mergeGroupsWithCodex,
  resolveCodexOrgs,
} from "@/lib/codex-orgs";
import { branchForAbility } from "@/lib/ability-branch";
import type { Entity } from "@/lib/entities";

const mkOrg = (over: Partial<Entity>): Entity => ({
  id: "org-1",
  kind: "organization",
  name: "ECAP",
  alias: null,
  role: null,
  status: "Active",
  category: null,
  description: "",
  image_url: null,
  abilities: [],
  beast_traits: [],
  character_tier: null,
  animation_style: null,
  theme_color: null,
  accent_glow: null,
  card_theme: null,
  stats: {},
  parent_id: null,
  locked_fields: [],
  model_3d_url: null,
  sketches: [],
  theme_song_url: null,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  ...over,
});

describe("cross-UI org unification (codex-orgs)", () => {
  it("hydrates unlocked archive orgs from Codex canon and respects locked_fields", () => {
    const e = mkOrg({ name: "ECAP", description: "" });
    const h = hydrateGroupWithCodex(e, null, true);
    expect(h.description).toContain("Stitch is its public chairperson");
    expect(h.alias).toContain("E.C.A.P.");

    const locked = mkOrg({
      name: "ECAP",
      description: "Staff custom description",
      locked_fields: ["description"],
    });
    const hl = hydrateGroupWithCodex(locked, null, true);
    expect(hl.description).toBe("Staff custom description");
  });

  it("lets codex_edits.orgs override built-in Codex orgs and appends missing Codex orgs", () => {
    const edits = {
      orgs: [
        { id: "ecap", name: "ECAP", kind: "org", aka: ["E.C.A.P."], desc: "Updated in Codex" },
        { id: "o-new", name: "Sky Watch", kind: "org", aka: [], desc: "Added in Codex" },
      ],
    };
    const resolved = resolveCodexOrgs(edits);
    expect(resolved.find((o) => o.name === "Sky Watch")?.desc).toBe("Added in Codex");

    const merged = mergeGroupsWithCodex([mkOrg({ name: "ECAP" })], ["organization"], edits);
    expect(
      merged.some(
        (e) => e.name === "Sky Watch" && e.id === canonOrgId({ id: "o-new", name: "Sky Watch" }),
      ),
    ).toBe(true);
    expect(merged.find((e) => e.name === "ECAP")?.description).toBe("Updated in Codex");
  });

  it("maps abilities to Codex branches consistently", () => {
    expect(branchForAbility("Lightning Bolt").id).toBe("lightning");
    expect(branchForAbility("Pyromancy", "fire magic", "element").id).toBe("fire");
    expect(branchForAbility("Shadow Step", null, "art").id).toBe("assassin");
    expect(branchForAbility("Weird Unknown", null, "role").id).toBe("role_combat");
  });

  it("generates stable canonOrgId values and preserves non-Codex archive groups", () => {
    const idA = canonOrgId({ id: "o-sky", name: "Sky Watch" });
    const idB = canonOrgId({ id: "o-sky", name: "Sky Watch" });
    expect(idA).toBe(idB);
    expect(idA.startsWith("codex:org:")).toBe(true);

    const customOrg = mkOrg({ id: "org-local", name: "Unlisted Syndicate", description: "Custom" });
    const merged = mergeGroupsWithCodex([customOrg], ["organization"], null);
    expect(merged.some((g) => g.id === "org-local" && g.description === "Custom")).toBe(true);
  });

  it("keeps existing non-empty archive descriptions when Codex sync is disabled", () => {
    const e = mkOrg({ name: "ECAP", description: "Archive note", locked_fields: [] });
    const result = hydrateGroupWithCodex(e, null, false);
    expect(result.description).toBe("Archive note");
  });
});
