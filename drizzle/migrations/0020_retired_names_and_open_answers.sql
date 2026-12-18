-- 0020_retired_names_and_open_answers.sql
-- Robin's rulings of 18 Dec 2026, idempotent and lock-safe:
--  * retired draft and real-world names never appear as in-story names (Chronicle v1.12):
--    John -> Dorian, Rifat -> Derek, Liam -> Eldrich, Ayman -> Ayaan, and every other name in the
--    cast chart's real-name column (src/lib/retired-names.json, checked by
--    src/test/series-placement.test.ts). Whole words only. Applied to timeline events, card text
--    and dossier stories that are not staff-locked, lore notes, and the keys of shared Codex
--    event placements (codex_edits.evSer) so placements follow the renamed events. "Robin" is
--    left alone: it maps to both Ethan and Elizah, so a person must choose. Names stay merge and
--    search aliases (ALIAS_MAP, entity_name_aliases); real_name facts are not touched here.
--  * open questions answered: clone-Elizah's Season 4 end (Khalid kills only the clone body, as
--    a trick on Khalid; Elizah returns inside Ethan and restarts as a soul from zero) and his look
--    (messy white hair, narrow dark red eyes, slightly paler skin) are added to Elizah's card
--    text and dossier story while those fields are unlocked and do not already say it.
-- Nothing is deleted; 0003 snapshots every changed card.

CREATE OR REPLACE FUNCTION pg_temp.scu_retire(src text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  t text := src;
BEGIN
  IF t IS NULL OR t = '' THEN RETURN t; END IF;
  t := regexp_replace(t, '\mJohn\M', 'Dorian', 'g');
  t := regexp_replace(t, '\mRifat\M', 'Derek', 'g');
  t := regexp_replace(t, '\mLiam\M', 'Eldrich', 'g');
  t := regexp_replace(t, '\mAyman\M', 'Ayaan', 'g');
  t := regexp_replace(t, '\mJubayer\M', 'Zayn', 'g');
  t := regexp_replace(t, '\mMarufa\M', 'Xinea', 'g');
  t := regexp_replace(t, '\mNawshin\M', 'Valeria', 'g');
  t := regexp_replace(t, '\mNisha\M', 'Nilanjona', 'g');
  t := regexp_replace(t, '\mEla\M', 'Grace', 'g');
  t := regexp_replace(t, '\mRafi\M', 'Weston', 'g');
  t := regexp_replace(t, '\mRohan\M', 'Damian', 'g');
  t := regexp_replace(t, '\mFahad\M', 'Rowan', 'g');
  t := regexp_replace(t, '\mSammam\M', 'Samuel', 'g');
  t := regexp_replace(t, '\mTamim\M', 'David', 'g');
  t := regexp_replace(t, '\mLuba\M', 'Maliha', 'g');
  t := regexp_replace(t, '\mAriyan\M', 'Aariz', 'g');
  t := regexp_replace(t, '\mNusrat\M', 'Saya', 'g');
  t := regexp_replace(t, '\mMadhobi\M', 'Nytheris', 'g');
  t := regexp_replace(t, '\mHumayra\M', 'Amaya', 'g');
  t := regexp_replace(t, '\mShakti\M', 'Yoshiko', 'g');
  t := regexp_replace(t, '\mMubasshir\M', 'Evan', 'g');
  t := regexp_replace(t, '\mBilly\M', 'Joe', 'g');
  RETURN t;
END $$;

-- 1. Timeline events (no locks on this table).
UPDATE public.timeline_events
   SET title = pg_temp.scu_retire(title),
       description = pg_temp.scu_retire(description)
 WHERE title IS DISTINCT FROM pg_temp.scu_retire(title)
    OR description IS DISTINCT FROM pg_temp.scu_retire(description);

-- 2. Card text and dossier stories, only where staff have not locked the field.
UPDATE public.entities
   SET description = pg_temp.scu_retire(description)
 WHERE description IS DISTINCT FROM pg_temp.scu_retire(description)
   AND NOT ('description' = ANY (coalesce(locked_fields, '{}')));

UPDATE public.entities
   SET stats = jsonb_set(stats, '{dossier,all,story}', to_jsonb(pg_temp.scu_retire(stats #>> '{dossier,all,story}')))
 WHERE jsonb_typeof(stats #> '{dossier,all,story}') = 'string'
   AND stats #>> '{dossier,all,story}' IS DISTINCT FROM pg_temp.scu_retire(stats #>> '{dossier,all,story}')
   AND NOT ('stats' = ANY (coalesce(locked_fields, '{}')));

-- 3. Lore notes.
DO $$
BEGIN
  IF to_regclass('public.lore_notes') IS NULL THEN RETURN; END IF;
  UPDATE public.lore_notes
     SET text = pg_temp.scu_retire(text)
   WHERE text IS DISTINCT FROM pg_temp.scu_retire(text);
END $$;

-- 4. Shared Codex placements are keyed by event title: move them to the canon title.
UPDATE public.app_settings
   SET value = jsonb_set(value, '{evSer}', (
         SELECT coalesce(jsonb_object_agg(k, v), '{}'::jsonb) FROM (
           SELECT DISTINCT ON (pg_temp.scu_retire(e.key)) pg_temp.scu_retire(e.key) AS k, e.value AS v
             FROM jsonb_each(value -> 'evSer') AS e
            ORDER BY pg_temp.scu_retire(e.key), (e.key = pg_temp.scu_retire(e.key)) DESC) AS x)),
       updated_at = now()
 WHERE key = 'codex_edits'
   AND jsonb_typeof(value -> 'evSer') = 'object'
   AND EXISTS (SELECT 1 FROM jsonb_object_keys(value -> 'evSer') AS kk
                WHERE kk IS DISTINCT FROM pg_temp.scu_retire(kk));

-- 5. Answered open questions on Elizah's card (exact text, once, unlocked fields only).
UPDATE public.entities
   SET description = replace(description, 'His death opens the way for Valeria.',
                             'His death opens the way for Valeria.' || ' Khalid kills only the clone body, grown from Ethan’s tissue, as a trick on Khalid; Ethan chooses to tame both blood and wind, and Elizah returns inside him and restarts as a soul from zero. His look: messy white hair, narrow dark red eyes and slightly paler skin.')
 WHERE kind = 'character' AND lower(btrim(name)) = 'elizah'
   AND position('His death opens the way for Valeria.' IN description) > 0
   AND position('restarts as a soul from zero' IN description) = 0
   AND NOT ('description' = ANY (coalesce(locked_fields, '{}')));

UPDATE public.entities
   SET stats = jsonb_set(stats, '{dossier,all,story}', to_jsonb(
         replace(replace(stats #>> '{dossier,all,story}',
                 'S4 dies to Khalid by choice;', 'S4 dies to Khalid by choice, as a trick on Khalid: only the clone body dies, Ethan chooses to tame blood and wind, and Elizah returns inside him and restarts as a soul from zero;'),
                 '

Relationships: Ethan; Zayn;', '

Appearance: Messy white hair, narrow dark red eyes and slightly paler skin; the clone body is grown from Ethan’s tissue.

Relationships: Ethan; Zayn;')))
 WHERE kind = 'character' AND lower(btrim(name)) = 'elizah'
   AND jsonb_typeof(stats #> '{dossier,all,story}') = 'string'
   AND position('restarts as a soul from zero' IN stats #>> '{dossier,all,story}') = 0
   AND position('Appearance:' IN stats #>> '{dossier,all,story}') = 0
   AND NOT ('stats' = ANY (coalesce(locked_fields, '{}')));
