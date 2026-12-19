/**
 * Opens the one shared staff ability-assignment dialog from any style (and from the Codex via
 * host.assignAbility). AbilityAssignRoot (mounted at the root) listens and lazy-loads the dialog,
 * so callers only dispatch an event and the entry bundle stays light.
 */
export const ABILITY_ASSIGN_EVENT = "scu:assign-ability";

export interface AbilityAssignRequest {
  /** Ability name or registry key (Codex names such as "Earth Awakening" work too). */
  ability: string;
  /** Characters to preselect (card ids). */
  characterIds?: string[] | undefined;
  /** Characters to preselect by display or Codex canon name (resolved against the archive). */
  characterNames?: string[] | undefined;
  /** When true, preselect all missing Codex canon holders for this ability. */
  selectCanon?: boolean | undefined;
}

export function openAbilityAssign(req: AbilityAssignRequest): void {
  if (typeof window === "undefined" || !req?.ability?.trim()) return;
  window.dispatchEvent(
    new CustomEvent<AbilityAssignRequest>(ABILITY_ASSIGN_EVENT, {
      detail: {
        ability: req.ability.trim().slice(0, 120),
        characterIds: req.characterIds,
        characterNames: req.characterNames,
        selectCanon: req.selectCanon,
      },
    }),
  );
}
