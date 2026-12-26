import { describe, expect, it } from "vitest";
import {
  DOMAINS,
  DOMAIN_EMBLEM_IDS,
  getDomainConfig,
  isDomainEmblemId,
  resolveDomainForAbility,
  serializeDomainConfig,
} from "@/data/domains";
import { EMBLEM_CATALOG, EMBLEM_CATEGORIES } from "@/lib/emblem-catalog";
import { resolveCustomAbilityEmblem } from "@/lib/ability-emblem-resolver";

describe("Domain Expansion Emblems", () => {
  it("contains all 5 reference seals and 3 custom SCU seals", () => {
    expect(DOMAINS).toHaveLength(8);
    expect(DOMAIN_EMBLEM_IDS).toHaveLength(8);

    const reference = DOMAINS.filter((d) => d.storyMatchType === "reference");
    const custom = DOMAINS.filter((d) => d.storyMatchType === "scu-custom");
    expect(reference).toHaveLength(5);
    expect(custom).toHaveLength(3);

    for (const id of DOMAIN_EMBLEM_IDS) {
      expect(isDomainEmblemId(id)).toBe(true);
      expect(getDomainConfig(id)?.codexMot).toMatch(/^dom/);
    }
  });

  it("resolves story domains for Asetra, Damian (Black Box), Eldrich, and Binding Shrine", () => {
    expect(resolveDomainForAbility("Black Box")?.id).toBe("black_box_domain");
    expect(resolveDomainForAbility("Asetra's Dream Domain")?.id).toBe("violet_lotus");
    expect(resolveDomainForAbility("Aldercrest Eclipse")?.id).toBe("aldercrest_eclipse_domain");
    expect(resolveDomainForAbility("Shrine of Binding Vows")?.id).toBe("binding_shrine_domain");
    expect(resolveDomainForAbility("Crimson Flame Domain")?.id).toBe("crimson_flame");
    expect(resolveDomainForAbility("Arcane Aqua Seal")?.id).toBe("arcane_aqua_seal");
    expect(resolveDomainForAbility("Cyan Sigil")?.id).toBe("cyan_sigil");
    expect(resolveDomainForAbility("Dual-Polarity Core")?.id).toBe("dual_polarity_core");
  });

  it("registers all 8 domain emblems in EMBLEM_CATALOG and ability emblem resolver", () => {
    expect(EMBLEM_CATEGORIES).toContain("Domain Expansion Emblems");
    const domainCatalogEntries = EMBLEM_CATALOG.filter(
      (e) => e.category === "Domain Expansion Emblems",
    );
    expect(domainCatalogEntries).toHaveLength(8);

    for (const domain of DOMAINS) {
      const entry = domainCatalogEntries.find((e) => e.id === domain.id);
      expect(entry).toBeDefined();
      expect(entry?.codexMot).toBe(domain.codexMot);
    }

    expect(resolveCustomAbilityEmblem("Black Box")).toBe("black_box_domain");
    expect(resolveCustomAbilityEmblem("Asetra Dream Domain")).toBe("violet_lotus");
    expect(resolveCustomAbilityEmblem("Eldrich Cursed Domain")).toBe("aldercrest_eclipse_domain");
    expect(resolveCustomAbilityEmblem("Domain Expansion")).toBe("binding_shrine_domain");
  });

  it("serializes domain configs cleanly as valid JSON", () => {
    for (const domain of DOMAINS) {
      const raw = serializeDomainConfig(domain);
      const parsed = JSON.parse(raw) as { id: string; palette: { primary: string } };
      expect(parsed.id).toBe(domain.id);
      expect(parsed.palette.primary).toMatch(/^#/);
    }
  });
});
