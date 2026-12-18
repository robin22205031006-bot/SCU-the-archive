# Spoiler seal: server-side enforcement (design, not implemented)

Status: documented only. The seal is still applied in the browser (src/lib/spoiler-runtime.ts,
src/lib/spoiler-settings.ts). RLS alone cannot reproduce exactly what readers see today.

## Why RLS cannot match the app exactly

- The seal is computed from bundled data, not the database: the Chronicle order comes from
  src/generated/codex-canon.json (plus `codex_edits` additions, deletions and moves), first
  appearances from each event's `who` list, and deaths/returns from the canon cast.
- Rows are matched to Chronicle people by name through `codexCastName` (canon name, then every
  alias split on `,`/`/`), with ALIAS_MAP and story-key folding upstream. The SQL would need a
  copy of this logic and must stay in step with every lore update.
- Sealed timeline rows are only the synthetic `codex:ev:` rows; archive `timeline_events` rows
  stay visible to readers by design, so `timeline_events` needs no policy change.
- Death rewinding changes a column value (`status` reads "Alive"); RLS filters rows and cannot
  rewrite a value.
- The Codex page (public/codex/index.html) and codex-canon.json ship the whole Chronicle to
  every visitor, so hiding database rows does not hide the story itself.

## Concrete design if the owner wants it

1. Migration adds `public.sealed_character_names` (text, maintained by a generated migration
   from codex-canon.json, one row per cast name with its first-appearance index) and a
   stable function `public.reader_seal_index()` reading `app_settings.spoiler_mask.seal`.
2. A SECURITY DEFINER helper `public.entity_sealed(name, alias, kind)` mirrors `codexCastName`.
3. Replace the entities SELECT policy with
   `is_staff(auth.uid()) OR NOT entity_sealed(name, alias, kind)`.
4. Status rewinding moves into a `reader_entities` view; every read path (shared queries,
   realtime, Codex feed, Sync check, MCP tools) switches to it.

## Cost and risk

- Roughly 2 to 3 days plus a generator and parity tests against `applySealToCharacters`.
- Every lore update must regenerate the name table; a drift hides or shows the wrong people.
- 'View as reader' is display-only, so staff would still read everything over REST (intended).
- Realtime and the Sync check read entities directly; a too-strict policy silently drops rows
  there, and a failure breaks the archive instead of failing open as the browser seal does.
- Benefit is limited while the Codex bundle carries the full Chronicle.

Recommendation: keep the seal as a reading aid, not a secret. Store truly secret lore outside
public data until the owner accepts the cost above.
