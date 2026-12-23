-- Complete idempotent sync: character_relationships -> entity_relations
-- Convention:
--   parent: source_id = parent, target_id = child
--   mentor: source_id = mentor/senior, target_id = student/junior
-- Does NOT delete any existing records or drop character_relationships.

-- 0) Ensure entity_relations allows all canonical relation kinds used by the app and step 3
ALTER TABLE public.entity_relations DROP CONSTRAINT IF EXISTS entity_relations_rel_check;
ALTER TABLE public.entity_relations ADD CONSTRAINT entity_relations_rel_check CHECK (
  rel IN (
    'commands', 'ally', 'rival', 'mentor', 'kin',
    'parent', 'sibling', 'spouse', 'ancestor',
    'lover', 'best_friend', 'enemy', 'contract'
  )
);

-- 1) Confirmed directional parent -> child links (4 rows)
WITH parent_pairs(parent_name, child_name, label) AS (
  VALUES
    ('Wajda',             'Zayn Hayes',         'Mother'),
    ('Ethan''s father',   'Ethan Thorne',       'Father'),
    ('Steven Aldercrest', 'Eldrich Aldercrest', 'Father'),
    ('Aleya',             'Nilanjona',          'Mother')
)
INSERT INTO public.entity_relations (source_id, target_id, rel, label)
SELECT p.id, c.id, 'parent', parent_pairs.label
FROM parent_pairs
JOIN public.entities p ON lower(p.name) = lower(parent_pairs.parent_name) AND p.kind = 'character'
JOIN public.entities c ON lower(c.name) = lower(parent_pairs.child_name)  AND c.kind = 'character'
WHERE p.id <> c.id
ON CONFLICT (source_id, target_id, rel) DO UPDATE
  SET label = COALESCE(public.entity_relations.label, EXCLUDED.label);

-- 2) Confirmed directional mentor/senior -> student/junior links (15 rows)
-- (Kensho Arashi -> Xinea Vale, Marcello Corvani -> Orion, Silas Duskmoor -> Rowan Colloway,
--  and Zaan Al-Murad -> ancestor -> Ethan Thorne already exist in entity_relations.)
WITH mentor_pairs(mentor_name, student_name, label) AS (
  VALUES
    ('Samuel Sterling',      'Aariz Maddox',         NULL),
    ('Nytheris',             'Amaya',                NULL),
    ('Eldrich Aldercrest',   'Damian Brown',         NULL),
    ('Ethan Thorne',         'Aariz Maddox',         NULL),
    ('Grace',                'Maliha',               NULL),
    ('Sean Stone',           'Major General Stitch', 'Senior'),
    ('Major General Stitch', 'Marcello Corvani',     NULL),
    ('Marcello Corvani',     'Yoshiko Arashi',       NULL),
    ('Ethan Thorne',         'Nur',                  NULL),
    ('Major General Stitch', 'Saya',                 NULL),
    ('Sean Stone',           'William Victor',       'Senior'),
    ('Valeria',              'Saya',                 NULL),
    ('Valeria',              'Yoshiko Arashi',       NULL),
    ('William Victor',       'Ayaan Siddique',       NULL),
    ('Zaan Al-Murad',        'Ethan Thorne',         'Mentor and maternal ancestor')
)
INSERT INTO public.entity_relations (source_id, target_id, rel, label)
SELECT m.id, s.id, 'mentor', mentor_pairs.label
FROM mentor_pairs
JOIN public.entities m ON lower(m.name) = lower(mentor_pairs.mentor_name)  AND m.kind = 'character'
JOIN public.entities s ON lower(s.name) = lower(mentor_pairs.student_name) AND s.kind = 'character'
WHERE m.id <> s.id
ON CONFLICT (source_id, target_id, rel) DO UPDATE
  SET label = COALESCE(public.entity_relations.label, EXCLUDED.label);

-- 3) Remaining symmetric links migrated idempotently from character_relationships
-- (Note: skips duplicate reversed pairs if already present in entity_relations;
--  preserves character_relationships and never deletes existing records.)
INSERT INTO public.entity_relations (source_id, target_id, rel, label)
SELECT DISTINCT
  LEAST(cr.character_id_1, cr.character_id_2) AS source_id,
  GREATEST(cr.character_id_1, cr.character_id_2) AS target_id,
  CASE cr.relationship_type
    WHEN 'brother_sister'  THEN 'sibling'
    WHEN 'brother_brother' THEN 'sibling'
    WHEN 'sister_sister'   THEN 'sibling'
    WHEN 'siblings'        THEN 'sibling'
    WHEN 'spouses'         THEN 'spouse'
    WHEN 'lovers'          THEN 'lover'
    WHEN 'best_friends'    THEN 'best_friend'
    WHEN 'rivals'          THEN 'rival'
    WHEN 'ally'            THEN 'ally'
    WHEN 'enemy'           THEN 'enemy'
  END AS rel,
  NULL::text AS label
FROM public.character_relationships cr
WHERE cr.character_id_1 <> cr.character_id_2
  AND cr.relationship_type IN (
    'brother_sister', 'brother_brother', 'sister_sister', 'siblings',
    'spouses', 'lovers', 'best_friends', 'rivals', 'ally', 'enemy'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.entity_relations er
    WHERE er.rel = CASE cr.relationship_type
      WHEN 'brother_sister'  THEN 'sibling'
      WHEN 'brother_brother' THEN 'sibling'
      WHEN 'sister_sister'   THEN 'sibling'
      WHEN 'siblings'        THEN 'sibling'
      WHEN 'spouses'         THEN 'spouse'
      WHEN 'lovers'          THEN 'lover'
      WHEN 'best_friends'    THEN 'best_friend'
      WHEN 'rivals'          THEN 'rival'
      WHEN 'ally'            THEN 'ally'
      WHEN 'enemy'           THEN 'enemy'
    END
    AND (
      (er.source_id = cr.character_id_1 AND er.target_id = cr.character_id_2)
      OR (er.source_id = cr.character_id_2 AND er.target_id = cr.character_id_1)
    )
  )
ON CONFLICT (source_id, target_id, rel) DO NOTHING;
