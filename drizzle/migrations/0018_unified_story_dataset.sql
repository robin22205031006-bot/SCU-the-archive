-- 0018_unified_story_dataset.sql
-- One story dataset for every UI style (Classic, Nexus, Manga, Minimal, Codex). Generated from
-- src/generated/codex-canon.json (the SCU Codex canon incl. the 10-11 Dec lore update) and
-- checked by src/test/story-dataset.test.ts. Idempotent and merge-safe, like 0014 and 0017:
--  * every Codex canon character is matched to its archive card by exact name, the app's alias
--    key (ALIAS_MAP), entity_name_aliases, or a canon title used as a card name; a canon
--    character with no card gets one (names the merged-name guard rejects are skipped);
--  * matched cards: empty, unlocked fields are filled with canon text (description, role,
--    stats.real_name, stats.bloodline); hand-entered values are only changed where they directly
--    contradict the 11 Dec canon and are not staff-locked: titles the canon retired are removed
--    from alias and missing canon titles appended, and status follows the canon's alive/dead;
--  * nothing is deleted and locked_fields are never touched. The archive revision triggers (0003)
--    keep a snapshot of every changed card.
-- Also: staff may share Codex story edits (app_settings codex_edits), and the story tables are
-- published to Supabase Realtime so every open style refreshes after any write.

CREATE OR REPLACE FUNCTION pg_temp.scu_norm(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT lower(regexp_replace(btrim(translate(coalesce(t, ''), '‘’“”', '''''""')), '\s+', ' ', 'g'))
$$;
CREATE OR REPLACE FUNCTION pg_temp.scu_title_key(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(pg_temp.scu_norm(t), '^the ', '')
$$;

DO $$
DECLARE
  r record;
  target uuid;
  target_name text;
  cur_alias text;
  cur_desc text;
  cur_role text;
  cur_status text;
  cur_stats jsonb;
  locked text[];
  db_canon text;
  parts text[];
  add_title text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('Ethan Thorne', ARRAY['ethan thorne', 'ethan'], ARRAY['gale warden', 'wind guardian (never rules)', 'sky guardian'], ARRAY['Gale Warden', 'Wind Guardian (never rules)', 'Sky Guardian'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Aerokinesis: control of air, wind and pressure, fought through techniques like Windstep, Gale Guard, Pressure Break and Sky Rend. He holds the Wind Guardian title and its abilities after beating the Wind Guardian in Season 5, though he never ruled as one. After ending Isaac he becomes Sky Guardian, a higher guardianship with wind-and-sky abilities (thunder, storms, clouds and the like), whose duties mean he can no longer be the hero who goes to save people. In Season 1 he never used wind as a weapon: he saw it as a friend. From Season 5 he runs both engines at once, polite and savage together. His father, a police officer (RAB) from Bangladesh, outranked Agnus; an elder brother tormented him; his maternal grandfather, a great tactician, knew Arashi. Eldrich’s childhood ritual made the alter-ego persona the host of the blood.', '{"real_name":"Robin","bloodline":"Wind is his own. Zaan’s line through his maternal side; the Zaan and Khalid blood is hosted by Elizah, not by Ethan’s body"}'::jsonb),
    ('Elizah', ARRAY['elizah'], ARRAY['omen'], ARRAY['Omen'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Hemokinesis: complete control of blood as fuel, weapon, armor and memory, including Sanguine Shift (moving through his own blood) and blood constructs. Ethan’s alter ego, built in a lonely, bullied childhood. For a time he lived in a clone of Ethan’s body, which he kept alive by pushing blood through it himself. His blueprint always lives inside Ethan. In Season 4 he walks to Khalid knowing he will die, after giving Damian and Valeria Khalid’s secrets: his personas, his clone bodies and how to end him. His death opens the way for Valeria. At the Redline 1 ending Damian puts his soul into Ethan’s dead body. In Between Worlds 2 Grace’s Judgement rules him an anomaly and removes him; he does not resist, and Ethan recreates him. Ethan can recreate him from zero; if Ethan dies, Elizah survives only in a host body.', '{"real_name":"Robin","bloodline":"Hosts the Zaan and Khalid blood that Ethan’s body rejected"}'::jsonb),
    ('Zayn Hayes', ARRAY['zayn hayes'], ARRAY['duskblade', 'black knight'], ARRAY['Duskblade', 'Black Knight'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Astrapo-Electrokinesis: electricity, lightning and thunder. Red lightning (Crimson Astrapo), inherited from Dorian, as his execution mode. Near the end of Season 1 he tells David he is his brother, and after Ethan’s fall he leads the Sentinels with Xinea. In Season 2 he kills Agnus and ends his puppeted mother and sister. In Season 5 his lightning revives Weston: “Welcome back, Velocity Beast.”', '{"real_name":"Jubayer","bloodline":"El-Mansur (elder son of Altan “Agnus” El-Mansur); elder brother of David"}'::jsonb),
    ('Xinea', ARRAY['xinea'], ARRAY['nyxia', 'nyxia prime'], ARRAY['Nyxia', 'Nyxia Prime'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Aether Dominion: control of the layer between matter and soul. Phasing, soul-touch and void erasure. Her early healing and fire were leaks of Aether. Destroying Asetra in Season 3 costs her her power, and Grace’s Judgement Reversal restores it in Season 5. After Season 5 and before Redline she gives up her power, using Ayaan’s tech and an Aether siphon stone. As a child she was spared by Arashi, who refused the Nullborn order to kill her. In Between Worlds 2, at Aethmos, she receives Grace’s signal but is not ready to help the heroes, until Asetra inspires her and tells her why she is the Balance host. Her Aether, which can pierce any matter, even the void itself, finds Grace’s location, and in Nyxia form she rescues Tedmond and Grace from the void.', '{"real_name":"Marufa","bloodline":"Balance host"}'::jsonb),
    ('Valeria', ARRAY['valeria'], ARRAY['ravenblade'], ARRAY['Ravenblade'], ARRAY[]::text[], 'Redline', 'Alive', 'Peak human assassin: Shadow Step, silent movement and the finest sword in the SCU. An incorruptible mind. Later wields Kara Yazgı. Underworld killers call her “Anna”. She entrusts Kara Yazgı to Saya at the end of the Sentinels series, before the Mateo fight, and can still borrow it. Invited to Redline, she never joins. She builds the Obsidians at the end of Redline 2.', '{"real_name":"Nawshin","bloodline":"Al-Ahd"}'::jsonb),
    ('Nilanjona', ARRAY['nilanjona'], ARRAY['velonda', 'water guardian (aqua guardian)'], ARRAY['Velonda', 'Water Guardian (Aqua Guardian)'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Hydrokinesis: water’s flow, pressure and state. Stronger near water and with a calm mind. Accepts the Water Guardian’s path. Called “Nila”. Cryokinesis as the Water Guardian. Her home is Saidpur; her mother Aleya is the previous Water Guardian and her grandmother is Saery. She defeats her stepmother in Season 2, accepts the guardianship in Season 4 and returns with ice in Season 5.', '{"real_name":"Nisha","bloodline":"The Nezha (water clan)"}'::jsonb),
    ('Grace', ARRAY['grace'], ARRAY['bearer of athena''s judgement'], ARRAY['Bearer of Athena’s Judgement'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Divine Healing (Aegis of Mercy) and Athena’s Judgement, the Golden Eye: a court that weighs absolute moral weight. Inside it nobody can use any ability, Grace included, and her only tool is a holy weapon. Holder of the light core. Her Judgement is defensive, with an offensive side too. In the Golden Court a proven charge strips abilities for a period, and a wrong charge punishes Grace. In Season 5 her Judgement Reversal returns Nyxia’s Aether, at the cost of her full Judgement. In Between Worlds 2 Isaac voids her first. There, in an inspiring moment, she sees the first Judgement bearer, who inspires her to use the ability she believed no longer existed in her. It still does: she is its holder, which is why she is the other half of the Balance, alongside Xinea. When she uses it, it connects with Xinea, whose Aether finds her; Xinea, in Nyxia form, rescues her and Tedmond from the void. She rules Elizah an anomaly and restores Ethan at no cost to herself.', '{"real_name":"Ela","bloodline":"None (chosen by the Aldercrest Pendant)"}'::jsonb),
    ('Weston Hale', ARRAY['weston hale'], ARRAY['velocity beast'], ARRAY['Velocity Beast'], ARRAY[]::text[], 'Sentinels', 'Alive', 'White Lightning Drive: kinetic speed that stacks momentum and exists only while he moves. His white lightning also lets him time run. Dimensional running comes later through Ayaan’s tech, and each use ages him; Ayaan’s panther-type nano suit lets him survive his own output. Revived by Zayn’s lightning in Season 5, with no sacrifice.', '{"real_name":"Rafi","bloodline":"El-Mansur and unknown"}'::jsonb),
    ('Damian Brown', ARRAY['damian brown'], ARRAY['the card mage'], ARRAY['The Card Mage'], ARRAY['Arcane Tactician'], 'Redline', 'Dead', 'Strategy and Aldercrest spellcasting. His magic works through cards: preserved Aldercrest abilities, stored by his father’s ritual. The King card holds a copy of Eldrich’s hybrid ability. Domains, including the “Black Box”, and pact summoning of the legends.', '{"real_name":"Rohan","bloodline":"Aldercrest"}'::jsonb),
    ('Rowan Colloway', ARRAY['rowan colloway'], ARRAY['red saint'], ARRAY['Red Saint'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Red Flame Fist and super strength, then the Duskmoor flame, then earth. Defeats Silas, and beats Arthur alone in Season 4 Episode 11, where his Duskmoor Blue Flame awakens. His earth in Season 5 comes from his own hard work, not from Tedmond or any bloodline; no other Duskmoor has had it.', '{"real_name":"Fahad","bloodline":"Duskmoor"}'::jsonb),
    ('Ayaan Siddique', ARRAY['ayaan siddique'], ARRAY['echogrim'], ARRAY['Echogrim'], ARRAY[]::text[], 'Redline', 'Alive', 'Tech genius and tech support. His mind is his weapon, the seed of Echogrim. Formerly “the man in the chair”. Redline’s commanding lead with Samuel. He builds Weston’s suit and the tech behind Weston’s dimensional running, and after Season 5 upgrades with Alt David’s world tech.', '{"real_name":"Ayman","bloodline":"None"}'::jsonb),
    ('Samuel Sterling', ARRAY['samuel sterling'], ARRAY['ghost-01'], ARRAY['Ghost-01'], ARRAY[]::text[], 'Redline', 'Alive', 'Peak-human super-soldier with no powers: Ghost Sense awareness, extreme endurance, a hardened tie as a weapon, and anything else as a weapon. His punch on the way out of DEW gives Stitch his nose scar. His leak starts DEW’s exposure, and the Storm Rebellion follows. Redline’s commanding lead with Ayaan, absent in Redline 2. After Corvani’s death he ends 11 leaders and officers tied to the seven families.', '{"real_name":"Sammam","bloodline":"None"}'::jsonb),
    ('David (Dawood)', ARRAY['david (dawood)', 'david'], ARRAY['dagger wolf'], ARRAY['Dagger Wolf'], ARRAY[]::text[], 'Sentinels', 'Dead', 'Psychokinetic dagger mastery through the Call of Sharpness. Opens short-range portals with his daggers.', '{"real_name":"Tamim","bloodline":"El-Mansur (younger son of Agnus)"}'::jsonb),
    ('Maliha', ARRAY['maliha'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Sentinels', 'Dead', 'Healing and hand-to-hand combat. Arzuna captures her in Season 2. She stands beside Alt David in Season 4, and Arzuna ends her with the Lament Bite in Season 5.', '{"real_name":"Luba","bloodline":"None"}'::jsonb),
    ('Nur', ARRAY['nur'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Sentinels', 'Alive', 'Blood Magic that fuels, summons, binds and extends life, which he refuses to use. Carries Iqaris’s soul essence. He leads the next-generation demon-realm arc before Between Worlds (its name is open; it is not “Sentinels 2”). He refuses to believe Ethan is dead.', '{"real_name":"Nur","bloodline":"Demon by birth (Mephisto deal)"}'::jsonb),
    ('Aariz Maddox', ARRAY['aariz maddox'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Sentinels', 'Alive', 'Bestiakinesis and hyperkinesis: speaks with and becomes animals, with heightened senses. Gains a mythical beast’s power after defeating it.', '{"real_name":"Ariyan","bloodline":"Beast Clan"}'::jsonb),
    ('Saya', ARRAY['saya'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'Long-range weapons specialist raised in DEW. Valeria’s heir in skill, later holder of Kara Yazgı and heir to Anna’s sword.', '{"real_name":"Nusrat","bloodline":"None"}'::jsonb),
    ('Nytheris', ARRAY['nytheris'], ARRAY['the nature guardian'], ARRAY['The Nature Guardian'], ARRAY[]::text[], 'Legends and history', 'Alive', 'The Nature Guardian, an upper-level guardianship, present across eras.', '{"real_name":"Madhobi","bloodline":"Elf Clan"}'::jsonb),
    ('Amaya', ARRAY['amaya'], ARRAY['disciple of the nature guardian'], ARRAY['Disciple of the Nature Guardian'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Acidic poison in mist, streams and vapor. The only winged character in the SCU.', '{"real_name":"Humayra","bloodline":"None"}'::jsonb),
    ('Yoshiko Arashi', ARRAY['yoshiko arashi'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'Chaos and Order (Forward and Break commands), Shishōjutsu corpse control through ofuda, and a full weapon set.', '{"real_name":"Shakti","bloodline":"Kara, Kurohana clan (daughter of Arashi)"}'::jsonb),
    ('Derek Miles', ARRAY['derek miles'], ARRAY['vanguard-x'], ARRAY['Vanguard-X'], ARRAY[]::text[], 'Redline', 'Alive', 'The first Ichor subject: human strength and speed at full output, faster recovery, and the Vanguard Pistol. Shot at the mall bringing back Grace’s ring, then taken by DEW; Nullborn spies hid Anthony’s essence in his chip, which stays active until Season 3. Back as a hero in Season 5. In Redline he is acting commander, and later replaces Ghost as a Redline leader.', '{"real_name":"Rifat","bloodline":"None"}'::jsonb),
    ('Dorian Cross', ARRAY['dorian cross'], ARRAY['the red lightning'], ARRAY['The Red Lightning'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Red lightning, the last carrier of it, which disrupts blood art. Elite battle IQ. The last to hold the Architect Cube properly before Agnus.', '{"real_name":"John","bloodline":"El-Mansur genes (rejected the name)"}'::jsonb),
    ('Eldrich Aldercrest', ARRAY['eldrich aldercrest'], ARRAY['the warden'], ARRAY['The Warden'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Aldercrest magic. Cursed by Khalid. Stole the Architect Cube back from Agnus and gave it to Zaan. Born 1494, son of Steven. Khalid curses him half-demonic right after 1516. He leads the second-demon-war team, performs Ethan’s childhood ritual and mentors Damian. Khalid kills him at the graves in Season 3.', '{"real_name":"Liam","bloodline":"Aldercrest"}'::jsonb),
    ('Norman', ARRAY['norman'], ARRAY['the paleborne'], ARRAY['The Paleborne'], ARRAY['The Paleborn'], 'Villains and demons', 'Dead', 'Cursed vampire: strength, speed, regeneration, predator senses, partial shapeshifting and mass nightmare control. Cursed around 1515 in a solo fight, and absent from the 1516 battle. His infected army causes the mall outbreak before Season 1. Executed by Zayn in Season 2.', '{"real_name":"Norman","bloodline":"Demon Clan (turned)"}'::jsonb),
    ('Altan El-Mansur', ARRAY['altan el-mansur'], ARRAY['dread walker'], ARRAY['Dread Walker'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Qahr al-Wujud, making existence obey his will, and the Call of Sharpness, blades as authority. Had the Architect Cube from Eldrich for a bit of time. As a Cube guardian his body was enhanced and his mind slowly damaged. Gladiokinesis names his blades of ordered authority. Born in the 1970s (est.); in public a police officer, junior to Ethan’s father. One of the second-demon-war four (about 1990–2004): with Silas he kills the Prince of Demons and breaks Diablo. Zayn kills him in Season 2, and Damian summons him back in Between Worlds 2.', '{"real_name":"Agnus","bloodline":"El-Mansur"}'::jsonb),
    ('Silas Duskmoor', ARRAY['silas duskmoor'], ARRAY['seraph of the ash', 'dragon slayer'], ARRAY['Seraph of the Ash', 'Dragon Slayer'], ARRAY[]::text[], 'Legends and history', 'Dead', 'The Blue Flame, which burns only corrupted souls. Explosive, full-commitment fighting. Mara’s brother. He hunts Pristine in 1517–1520, and is half of the second-demon-war duo with Agnus. Beaten by Rowan, then killed by Arthur near the end of Season 3. Summoned in Between Worlds 2.', '{"real_name":"Silas","bloodline":"Duskmoor (son of Tedmond)"}'::jsonb),
    ('Marcello Corvani', ARRAY['marcello corvani'], ARRAY['the whale'], ARRAY['The Whale'], ARRAY[]::text[], 'Redline', 'Dead', 'No powers: stubbornness, leadership and mercy. Founded Redline’s team. Born about 1970 (est.) and raised by Stitch. He loses an eye to Alt David in the pocket dimension in 2005, leaves it with Aeric at the Season 1 finale, and directs Redline. Killed mid-Redline 2 by the third seven-families leader, whom he had spared.', '{"real_name":"Corvani","bloodline":"None"}'::jsonb),
    ('Kensho Arashi', ARRAY['kensho arashi'], ARRAY['blind blade'], ARRAY['Blind Blade'], ARRAY[]::text[], 'Kara and Kurohana', 'Dead', 'Blind swordsmanship that keeps improving. Taught Valeria’s sword philosophy and trained Mashiho. Born 1979. As a Nullborn leader he refused to kill the child Xinea and left the order. Killed from behind by Sloth in a Bloodline arc.', '{"real_name":"Arashi","bloodline":"Kara, Kurohana clan (Wrath)"}'::jsonb),
    ('Anna', ARRAY['anna', 'anna al-ahd'], ARRAY['anna la sarta'], ARRAY['Anna la Sarta'], ARRAY[]::text[], 'Legends and history', 'Alive', 'Peak human. Faced super beings without fear and won. Her ancestral sword passes through chosen heirs. Guardian of Kara Yazgı: she found it and did not forge it. Killed by Khalid around 1460, crucified to open the seal, without the sword.', '{"real_name":"Anna","bloodline":"Al-Ahd (elder daughter of Ramiz)"}'::jsonb),
    ('Issabela', ARRAY['issabela', 'issabela al-ahd'], ARRAY['zaynab'], ARRAY['Zaynab'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Led the Nullborn Rome cell; later a detached assassin. She spares Piedro, marries him and retires; dies around 1511 at seventy.', '{"real_name":"Issabela","bloodline":"Al-Ahd (younger daughter of Ramiz)"}'::jsonb),
    ('Anthony', ARRAY['anthony'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Dead', 'Rebuilt the Nullborn. His preserved essence was placed inside Derek Miles.', '{"real_name":"Anthony","bloodline":"None"}'::jsonb),
    ('Joe Rainer', ARRAY['joe rainer'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Sentinels', 'Dead', 'Not recorded in the files.', '{"real_name":"Billy","bloodline":"None"}'::jsonb),
    ('William Victor', ARRAY['william victor'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Dead', 'Scientist and HWKS veteran. Co-founded ECAP; his formula is the base of the A-IV serum.', '{"real_name":"Victor","bloodline":"None"}'::jsonb),
    ('Stitch', ARRAY['stitch'], ARRAY['major general'], ARRAY['Major General'], ARRAY[]::text[], 'Villains and demons', 'Dead', 'HWKS veteran and strategist who co-founded ECAP and turned the Old Order into DEW. Alt David’s partner in name only: each used the other, and each knew the other might end him.', '{"real_name":"Stitch","bloodline":"None"}'::jsonb),
    ('Kazumi', ARRAY['kazumi', 'kazumi kurahana'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Trained by elite killers inside the Kurohana.', '{"real_name":"Kurahana","bloodline":"Kara, Kurohana clan (daughter of Arashi)"}'::jsonb),
    ('Ramiz Al-Ahd', ARRAY['ramiz al-ahd'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Nullborn spy and assassin, and a guardian of Architect Cube fragments, which boosted his mind. He never held the Cube itself. Father of Anna and Issabela. Dies in Rome to a Borgia spear (about 1455–58), passing Khalid the pendant.', '{"real_name":"Ramiz","bloodline":"Al-Ahd"}'::jsonb),
    ('Soa Aldercrest', ARRAY['soa aldercrest'], ARRAY['fallen goddess'], ARRAY['Fallen Goddess'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Held Athena’s Judgement before Grace.', '{"real_name":"Soa","bloodline":"Aldercrest"}'::jsonb),
    ('Elina Quins', ARRAY['elina quins'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Eldrich’s love. No powers recorded.', '{"real_name":"Elina","bloodline":"None"}'::jsonb),
    ('Pristine', ARRAY['pristine', 'elizabeth pristine'], ARRAY['prismorph'], ARRAY['Prismorph'], ARRAY[]::text[], 'Villains and demons', 'Dead', 'Prismorph: real-time adaptive shapeshifting, speed over force. Twin Ascension when both bloodlines awaken. Born 1498.', '{"real_name":"Elizabeth Pristine","bloodline":"Demon Clan and Dragonic (Khalid and Freya)"}'::jsonb),
    ('Arzuna', ARRAY['arzuna'], ARRAY['the blue lament (unofficial)'], ARRAY['The Blue Lament (unofficial)'], ARRAY[]::text[], 'Sentinels', 'Alive', 'Unique vampiric hybrid with Blood Resonance, inheriting echoes of bonded people’s gifts. Azure Revenant State.', '{"real_name":"Arzuna","bloodline":"None"}'::jsonb),
    ('Arthur', ARRAY['arthur'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Dead', 'Pure dragon physiology: monstrous strength, dragon-scale durability and fast regeneration.', '{"real_name":"Arthur","bloodline":"Dragonic (son of Freya and Gabriel)"}'::jsonb),
    ('Gabriel', ARRAY['gabriel'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Dragon. Freya’s husband. Out of pride he spread the 1468 rumor that he had ended Tedmond. He threw baby Pristine from a mountain, and abandoned Freya after 1692.', '{"real_name":"Gabriel","bloodline":"Dragonic"}'::jsonb),
    ('Freya', ARRAY['freya'], ARRAY['the dragon mother'], ARRAY['The Dragon Mother'], ARRAY['Queen of Destruction'], 'Legends and history', 'Dead', 'Dragon, once a near-undefeated hero of the beast realm. A higher dragon who can birth special dragons. Gabriel’s wife, and mother of Arthur (hatched 1692) and of Pristine (born 1498, by Khalid). Killed by Khalid after 1692.', '{"real_name":"Freya","bloodline":"Dragonic"}'::jsonb),
    ('Niharo', ARRAY['niharo'], ARRAY['hell walker'], ARRAY['Hell Walker'], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Omni-Ergon: absorbs, stores, converts and releases any energy, as the vessel of all elements. Fire and flame, awakened at ten, and a flaming monkey-king mask. In Season 2 he leads the New Sentinels under another name.', '{"real_name":"Niharo","bloodline":"The Nezha prophecy’s all-element vessel"}'::jsonb),
    ('Alt Ethan', ARRAY['alt ethan'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Alternate timeline', 'Dead', 'The alternate Ethan, the most moral man turned threat.', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Alt Rowan', ARRAY['alt rowan'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Alternate timeline', 'Dead', 'The alternate Rowan, killed by Rowan and Samuel.', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Alt Weston', ARRAY['alt weston'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Alternate timeline', 'Dead', 'The alternate Weston, a Covenant prisoner who dies of extreme aging.', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Alt Zayn', ARRAY['alt zayn'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Alternate timeline', 'Alive', 'The alternate Zayn, manipulated by Asetra. Manipulated into fighting that universe’s Ethan, and died: “If it exists, I will find it…”', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Alt Xinea', ARRAY['alt xinea'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Alternate timeline', 'Alive', 'The alternate Xinea: Prime Nyxia of Earth Prime. She took Asetra’s test, didn’t use her power when attacked, and died.', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Alt David', ARRAY['alt david', 'alter david'], ARRAY['leader of the covenant'], ARRAY['Leader of the Covenant'], ARRAY[]::text[], 'Alternate timeline', 'Dead', 'Architect of the Covenant, using Ethereal Splicing and the Aether siphon stone. He wants the Architect Cube to rewrite everyone’s memories into his own world’s versions. He took Corvani’s eye in 2005, killed Stitch (end of Season 2 / start of Season 3) and Aeric (end of Season 4), stopped Arashi, and held Alt Weston prisoner.', '{"bloodline":"Alternate timeline"}'::jsonb),
    ('Evan Grant', ARRAY['evan grant'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'A Redline core team member.', '{"real_name":"Mubasshir","bloodline":"None"}'::jsonb),
    ('Tedmond Duskmoor', ARRAY['tedmond duskmoor'], ARRAY['the dragon hunter'], ARRAY['The Dragon Hunter'], ARRAY['Dragon Slayer'], 'Legends and history', 'Alive', 'The Blue Flame and raw skill. Spirit and dragon blood let him outlive normal humans. He fought Diablo only once, in 1508–1512. Khalid’s blood mark fails on him, because of the Duskmoor spirit genes. His children are Silas and Mara. Alive in the void until Xinea, in Nyxia form, rescues him and Grace in Between Worlds 2; Damian’s summoning of the legends fails on him, because he isn’t dead.', '{"real_name":"Tedmond","bloodline":"Duskmoor"}'::jsonb),
    ('Mashiho Kurohana', ARRAY['mashiho kurohana'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Trained in exile by Arashi. Learns Kara curse-binding.', '{"real_name":"Mashiho","bloodline":"Kara, Kurohana clan (son of Pride)"}'::jsonb),
    ('Khalid', ARRAY['khalid'], ARRAY['kelvan'], ARRAY['Kelvan'], ARRAY[]::text[], 'Villains and demons', 'Dead', 'Abyssal Blood Dominion, living, corrupting blood, and Umbrakinesis, demonic shadow control. Curses through blood, which fail on Duskmoors. Personas that can each make a strong clone of themselves. Weakened for centuries by Dorian’s red lightning. He staged the loss of his own right arm.', '{"bloodline":"The Zaan and Khalid line; demonic through the Maphistoe pact at 14 (Mephisto and Maphistoe are one entity)"}'::jsonb),
    ('Asetra', ARRAY['asetra'], ARRAY['the sealed balance (human name jessy)'], ARRAY['The Sealed Balance (human name Jessy)'], ARRAY['Formerly Jessy'], 'Villains and demons', 'Dead', 'Atomokinesis, omniscience, oneirokinesis and psychological dominion. The most powerful being in the SCU. Her soul occupied Shina’s body, and her destruction in Season 3 frees Shina. Once she and the first Judgement bearer were together, but couldn’t help each other.', '{"bloodline":"Balance host"}'::jsonb),
    ('Isaac Ezekiel', ARRAY['isaac ezekiel'], ARRAY[]::text[], ARRAY[]::text[], ARRAY['Leader of The Unwritten'], 'Villains and demons', 'Alive', 'Genius intellect, technology and magic learned through sleep time jumps. Opens the void and jumps through time. A scar through his cheek from the bullet that killed Mira, and a mask he is never unmasked from.', '{"bloodline":"Human, of Thessavar; his mother was a witch, and witches raised and taught him after her death"}'::jsonb),
    ('Isaac’s father', ARRAY['isaac''s father'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Weakened the realm seals.', '{"bloodline":"None"}'::jsonb),
    ('Isaac’s mother', ARRAY['isaac''s mother'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Never taught her son witchcraft. Sold her soul to Mephisto to preserve his body.', '{"bloodline":"Witch"}'::jsonb),
    ('Mira', ARRAY['mira'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Dead', 'Isaac’s love in the HWKS era.', '{"bloodline":"None"}'::jsonb),
    ('Mephisto', ARRAY['mephisto'], ARRAY['the deal-maker'], ARRAY['The Deal-Maker'], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Contracts. He never lies, only chooses which truths to tell. Also called Maphistoe (one entity).', '{"bloodline":"Demon"}'::jsonb),
    ('Diablo', ARRAY['diablo'], ARRAY['right hand of the devil'], ARRAY['Right Hand of the Devil'], ARRAY['Demon King'], 'Villains and demons', 'Alive', 'Invades in the first demon war (1508–1512); scarred and drained in the second.', '{"bloodline":"Demon"}'::jsonb),
    ('Malachar', ARRAY['malachar'], ARRAY[]::text[], ARRAY[]::text[], ARRAY['Right Hand of the Devil'], 'Villains and demons', 'Alive', 'Unconfirmed: whether Malachar exists is still Robin’s call. Strategy and calculation.', '{"bloodline":"Demon"}'::jsonb),
    ('Iqaris', ARRAY['iqaris'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Witch arts, one of the few demons to master them.', '{"bloodline":"Demon"}'::jsonb),
    ('Zaan al-Murad', ARRAY['zaan al-murad', 'zaan'], ARRAY['the cursed prodigy', 'the first sentinel'], ARRAY['The Cursed Prodigy', 'the First Sentinel'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Revival science, blood regeneration, berserk strength and speed. Eldrich entrusted the Architect Cube to him. The original, instinctive Sanguine Shift user. Sealed in Nytheris’s forest. In Season 3, on no team, he finds and teaches the amnesiac Ethan. He dies with Shina in Season 4.', '{"bloodline":"None"}'::jsonb),
    ('Shina Nasrin', ARRAY['shina nasrin'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Dead', 'Zaan’s love. She dies with Zaan in Season 4.', '{"bloodline":"None"}'::jsonb),
    ('Ayesha Khatoon', ARRAY['ayesha khatoon'], ARRAY['grandma ayesha'], ARRAY['Grandma Ayesha'], ARRAY[]::text[], 'Legends and history', 'Alive', 'Sheltered Zaan and Shina.', '{"bloodline":"None"}'::jsonb),
    ('Raisa bint Khalid', ARRAY['raisa bint khalid'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Dead', 'Time-based revival research. She dies in the broken revival ritual (1454/55).', '{"bloodline":"None"}'::jsonb),
    ('Rahim Ibn Suleiman', ARRAY['rahim ibn suleiman'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Raisa’s husband.', '{"bloodline":"None"}'::jsonb),
    ('Mara Duskmoor', ARRAY['mara duskmoor'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Separates corruption from a person and burns only the corruption.', '{"bloodline":"Duskmoor (daughter of Tedmond)"}'::jsonb),
    ('Aeric Valenheart', ARRAY['aeric valenheart'], ARRAY['the cursesmith'], ARRAY['The Cursesmith'], ARRAY[]::text[], 'Kara and Kurohana', 'Dead', 'Cursed weapon crafting. Forged Kara Yazgı. He falls into the pocket dimension in 1354 and stays there twice. One of the second-demon-war four. Anna found and guarded Kara Yazgı. He leaves the pocket dimension with Corvani at the Season 1 finale, and Alt David assassinates him at the end of Season 4.', '{"bloodline":"Kara"}'::jsonb),
    ('Kael Agharri', ARRAY['kael agharri'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Dead', 'One of his bloodline’s most powerful warriors. Raised Niharo.', '{"bloodline":"Agharri fire clan"}'::jsonb),
    ('Seren Kara', ARRAY['seren kara'], ARRAY['curse-binder'], ARRAY['Curse-Binder'], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Binds protective curses into buildings and objects.', '{"bloodline":"Kara"}'::jsonb),
    ('Francisco', ARRAY['francisco'], ARRAY['nasab ibn khalil'], ARRAY['Nasab ibn Khalil'], ARRAY[]::text[], 'Legends and history', 'Alive', 'Nullborn operative, Khalid’s father. A triple agent for the Nullborn and the Borgia; beheaded by the Hidden Ones (about 1455).', '{"bloodline":"None"}'::jsonb),
    ('Mateo Cruz', ARRAY['mateo cruz'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'Regeneration through cancer fused with Ichor. His body learns from every death. Formerly “Javed”. The serum fused with his cancer cells, so he ages and can die of old age. His full ability is a secret, kept on purpose. After almost three years as a mercenary, the masked Isaac hires him.', '{"bloodline":"None"}'::jsonb),
    ('Alistair Quinn', ARRAY['alistair quinn'], ARRAY['the smiling man'], ARRAY['The Smiling Man'], ARRAY['The Joker'], 'Redline', 'Alive', 'Genius strategist bound by a Mephisto smile clause. Formerly Alistair Graye.', '{"bloodline":"None"}'::jsonb),
    ('Eveline', ARRAY['eveline'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Alistair’s sister.', '{"bloodline":"None"}'::jsonb),
    ('Raya', ARRAY['raya'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Alistair’s love.', '{"bloodline":"Married into Aldercrest"}'::jsonb),
    ('Arvin', ARRAY['arvin'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'Peak human: para-commando, NSI training and master-level strategy.', '{"bloodline":"None"}'::jsonb),
    ('Sean Stone', ARRAY['sean stone'], ARRAY['maverick #1'], ARRAY['Maverick #1'], ARRAY[]::text[], 'Others', 'Dead', 'Peak human. HWKS founder and the most dangerous man of his era.', '{"bloodline":"None"}'::jsonb),
    ('Adrian Kessler', ARRAY['adrian kessler'], ARRAY['maverick #2'], ARRAY['Maverick #2'], ARRAY[]::text[], 'Others', 'Alive', 'Peak human. Son of a corrupt chairperson; the man Stitch could never catch.', '{"bloodline":"None"}'::jsonb),
    ('Maverick #3', ARRAY['maverick #3'], ARRAY[]::text[], ARRAY['Maverick #3'], ARRAY[]::text[], 'Redline', 'Alive', 'Young, voiceless peak human who speaks through a device.', '{"bloodline":"None"}'::jsonb),
    ('Jada', ARRAY['jada'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Sentinels', 'Alive', 'Not recorded in the files.', '{"bloodline":"None"}'::jsonb),
    ('Pride', ARRAY['pride'], ARRAY['sin of pride'], ARRAY['Sin of Pride'], ARRAY[]::text[], 'Kara and Kurohana', 'Dead', 'Eldest and strongest of the seven siblings. Killed by his son Mashiho.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Greed', ARRAY['greed'], ARRAY['sin of greed'], ARRAY['Sin of Greed'], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Raised Kazumi on lies.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Lust', ARRAY['lust'], ARRAY['sin of lust'], ARRAY['Sin of Lust'], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Defeated by Arashi.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Sloth', ARRAY['sloth'], ARRAY['sin of sloth'], ARRAY['Sin of Sloth'], ARRAY[]::text[], 'Kara and Kurohana', 'Dead', 'Kills Arashi from behind; killed by Yoshiko and Kazumi.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Envy', ARRAY['envy'], ARRAY['sin of envy'], ARRAY['Sin of Envy'], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Not recorded in the files.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Gluttony', ARRAY['gluttony'], ARRAY['sin of gluttony'], ARRAY['Sin of Gluttony'], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Not recorded in the files.', '{"bloodline":"Kara, Kurohana clan"}'::jsonb),
    ('Kaizen', ARRAY['kaizen'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Pride’s son. With Isagi he hunts Mashiho, learns the truth, turns hero and joins the Obsidians.', '{"bloodline":"Kara, Kurohana clan (son of Pride)"}'::jsonb),
    ('Isagi', ARRAY['isagi'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Pride’s son. With Kaizen he hunts Mashiho, learns the truth, turns hero and joins the Obsidians.', '{"bloodline":"Kara, Kurohana clan (son of Pride)"}'::jsonb),
    ('Azwar', ARRAY['azwar'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'A main protagonist of Divine Beasts; his friendship with Azwain is central.', '{"bloodline":"Not recorded"}'::jsonb),
    ('Azwain', ARRAY['azwain'], ARRAY['prince of the beast realm'], ARRAY['Prince of the Beast Realm'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Prince of the beast realm and a main protagonist of Divine Beasts. His search for his father, the king, leads the heroes to the human realm.', '{"bloodline":"Beast Clan"}'::jsonb),
    ('The Beast King', ARRAY['the beast king'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Azwain’s father. Shown as a hero, he secretly worked with the dragons to conquer every other realm; killed in the human realm by Aariz.', '{"bloodline":"Beast Clan"}'::jsonb),
    ('Orion', ARRAY['orion'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Taken from a circus at 16 by Corvani in the early 2000s. His ECAP task force is stranded in another realm in 2005. In Divine Beasts he is the bridge between the realms with Aariz.', '{"bloodline":"Not recorded"}'::jsonb),
    ('Saya (Divine Beasts)', ARRAY['saya (divine beasts)'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Maya’s twin in Divine Beasts, and not the Redline Saya. Role open.', '{"bloodline":"Not recorded"}'::jsonb),
    ('Maya', ARRAY['maya'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Saya’s twin in Divine Beasts. Role open.', '{"bloodline":"Not recorded"}'::jsonb),
    ('Graye', ARRAY['graye'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'A Divine Beasts character, not Alistair (once “Alistair Graye”). Role open.', '{"bloodline":"Not recorded"}'::jsonb),
    ('Ayesha (Khalid’s mother)', ARRAY['ayesha (khalid''s mother)', 'ayesha'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Killed by her son in 1461 for the pendant fragment.', '{"bloodline":"None"}'::jsonb),
    ('Marco', ARRAY['marco'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Core member of the Nullborn Rome cell. Killed by Khalid in 1461.', '{"bloodline":"None"}'::jsonb),
    ('Mehnaz', ARRAY['mehnaz'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Core member of the Nullborn Rome cell. Killed by Khalid as Kelvan.', '{"bloodline":"None"}'::jsonb),
    ('Abdul', ARRAY['abdul'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Core member of the Nullborn Rome cell. Killed by Khalid as Kelvan.', '{"bloodline":"None"}'::jsonb),
    ('Hassan', ARRAY['hassan'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A Nullborn keeper of knowledge about the seal, who chose death rather than give it to Khalid.', '{"bloodline":"None"}'::jsonb),
    ('Piedro', ARRAY['piedro'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Dead', 'The beggar who stole Anna’s sword. Issabela spares him; he reforms, they marry and hide the sword. Khalid beheads him at her grave (about 1511).', '{"bloodline":"None"}'::jsonb),
    ('The Borgia (Rodrigo and Cesare)', ARRAY['the borgia (rodrigo and cesare)'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Took control of the Nullborn through a puppet leader until Anthony rebuilt it.', '{"bloodline":"None"}'::jsonb),
    ('Steven Aldercrest', ARRAY['steven aldercrest'], ARRAY['the guardian'], ARRAY['The Guardian'], ARRAY[]::text[], 'Legends and history', 'Dead', 'Eldrich’s father and a Cube guardian, who passed the Architect Cube to Dorian: “Destiny needs rebellion, not perfection.” Killed by Khalid in the ambush of about 1515.', '{"bloodline":"Aldercrest"}'::jsonb),
    ('Abbas', ARRAY['abbas'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'One-legged leader of the Forgotten Ones who betrayed Zaan’s location for gold.', '{"bloodline":"None"}'::jsonb),
    ('Dirham', ARRAY['dirham'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'Half-blind leader of the Forgotten Ones.', '{"bloodline":"None"}'::jsonb),
    ('Hisam', ARRAY['hisam', 'hisham'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A lonely village boy Zaan befriended with his last piece of bread. Later killed by Khalid.', '{"bloodline":"None"}'::jsonb),
    ('Mizan', ARRAY['mizan'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A villager Zaan befriended and meant to buy new shoes, who came with a spear and helped kill Shina and Grandma Ayesha.', '{"bloodline":"None"}'::jsonb),
    ('Raijan', ARRAY['raijan'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A villager Zaan befriended, who came with a spear and helped kill Shina and Grandma Ayesha.', '{"bloodline":"None"}'::jsonb),
    ('Shahdat', ARRAY['shahdat'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A young villager who admired Zaan.', '{"bloodline":"None"}'::jsonb),
    ('Rahmat', ARRAY['rahmat'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'A young villager who admired Zaan.', '{"bloodline":"None"}'::jsonb),
    ('Arashi’s wife', ARRAY['arashi''s wife'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Kara and Kurohana', 'Alive', 'Assaulted by Lust and threatened into silence by the brothers; mother of Yoshiko and Kazumi. Paralysed; granted death by her daughters.', '{"bloodline":"None"}'::jsonb),
    ('The former Wind Guardian', ARRAY['the former wind guardian'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'An arrogant Wind Guardian whom Ethan defeated at Yasnaya, the place Ethan was meant to rule.', '{"bloodline":"Guardian"}'::jsonb),
    ('The Water Guardian', ARRAY['the water guardian'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'The guardian destined to mentor Nilanjona.', '{"bloodline":"Guardian"}'::jsonb),
    ('The Sky Guardian', ARRAY['the sky guardian'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'The upper guardianship, one of the two with Nature, that Ethan takes after ending Isaac. No Sky Guardian is destroyed in Season 5.', '{"bloodline":"Guardian"}'::jsonb),
    ('Lucan Vale', ARRAY['lucan vale'], ARRAY['the godspeed anomaly'], ARRAY['The Godspeed Anomaly'], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Product of DEW’s Velocity Genome Program: Alt Weston’s clone. Fights Weston and Zayn in Season 2.', '{"bloodline":"None"}'::jsonb),
    ('Riven Creed', ARRAY['riven creed'], ARRAY['silent node'], ARRAY['Silent Node'], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Wears DEW’s Silent Node exosuit.', '{"bloodline":"None"}'::jsonb),
    ('Midory', ARRAY['midory'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'A later member of the Redline team. Little else is recorded.', '{"bloodline":"None"}'::jsonb),
    ('The HWKS vice captain', ARRAY['the hwks vice captain'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Sean’s closest friend, bought by the network. Arranged Sean’s murder; executed by Maverick #2.', '{"bloodline":"None"}'::jsonb),
    ('Adrian’s father', ARRAY['adrian''s father'], ARRAY['the chairperson'], ARRAY['The chairperson'], ARRAY[]::text[], 'Villains and demons', 'Alive', 'A corrupt chairperson behind HWKS who sacrificed his favorite son.', '{"bloodline":"None"}'::jsonb),
    ('The third leader', ARRAY['the third leader'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Alive', 'The seven families leader Corvani spared because of the child in his car, who later killed him.', '{"bloodline":"The seven families"}'::jsonb),
    ('Corvani’s wife', ARRAY['corvani''s wife'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'Secretly guarded by Redline and Valeria after his death.', '{"bloodline":"None"}'::jsonb),
    ('Corvani’s son', ARRAY['corvani''s son'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Redline', 'Alive', 'His adopted son, a primary-school boy, secretly guarded by Redline and Valeria after his father’s death.', '{"bloodline":"None"}'::jsonb),
    ('Ernesto Cruz', ARRAY['ernesto cruz'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Mateo’s father, a businessman who raised him alone. Framed and ruined by Ricardo Salcedo, paralysed, he dies trying to peel an orange for his son.', '{"bloodline":"None"}'::jsonb),
    ('Rosario', ARRAY['rosario'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Mateo’s mother, who died when he was a baby.', '{"bloodline":"None"}'::jsonb),
    ('Tomás Herrera', ARRAY['tomás herrera'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Mateo’s best friend; dies in a road accident.', '{"bloodline":"None"}'::jsonb),
    ('Lucía', ARRAY['lucía'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Mateo’s girlfriend. She leaves after the smoking scene, before Ernesto’s death; her birthday watch is still on his wrist.', '{"bloodline":"None"}'::jsonb),
    ('Ricardo Salcedo', ARRAY['ricardo salcedo'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Ernesto’s partner, who betrays and frames him.', '{"bloodline":"None"}'::jsonb),
    ('Señor Ibarra', ARRAY['señor ibarra'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'The strict warehouse boss who lets Mateo go.', '{"bloodline":"None"}'::jsonb),
    ('Quiroga', ARRAY['quiroga'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'The warehouse coworker who stands up for Mateo.', '{"bloodline":"None"}'::jsonb),
    ('Doña Inés', ARRAY['doña inés'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Ernesto’s carer.', '{"bloodline":"None"}'::jsonb),
    ('Valdés', ARRAY['valdés'], ARRAY['the bread woman'], ARRAY['The bread woman'], ARRAY[]::text[], 'Others', 'Alive', 'The baker who sends Mateo running home.', '{"bloodline":"None"}'::jsonb),
    ('Iker', ARRAY['iker'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Mateo’s rival.', '{"bloodline":"None"}'::jsonb),
    ('Dr Fabián Montero', ARRAY['dr fabián montero'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'The DEW-connected doctor whose daughter Mateo saves.', '{"bloodline":"None"}'::jsonb),
    ('Paloma', ARRAY['paloma'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Dr Montero’s daughter, saved by Mateo.', '{"bloodline":"None"}'::jsonb),
    ('Aleya', ARRAY['aleya'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Nilanjona’s mother, and the previous Water Guardian.', '{"bloodline":"The Nezha"}'::jsonb),
    ('Saery', ARRAY['saery'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Nilanjona’s grandmother, the only one who truly loved her. Her “cure” sends Nilanjona to her destiny.', '{"bloodline":"The Nezha"}'::jsonb),
    ('Nilanjona’s stepmother', ARRAY['nilanjona''s stepmother'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Alive', 'The cruel stepmother who tortured Nilanjona. Defeated by Nilanjona and her mother in Season 2.', '{"bloodline":"None"}'::jsonb),
    ('The man from the mountain', ARRAY['the man from the mountain'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'A weak but brave man who tries to “save” Nilanjona on the mountain, and whom she saves instead. Her future love.', '{"bloodline":"None"}'::jsonb),
    ('The Judgement bearer', ARRAY['the judgement bearer'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'The first bearer of Athena’s Judgement and Asetra’s partner, killed by humans around 380 BC. In Between Worlds 2 Grace sees him in the void, and he inspires her to use the Judgement again.', '{"bloodline":"None"}'::jsonb),
    ('The Architect', ARRAY['the architect'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Legends and history', 'Alive', 'The creator, the god. The Architect Cube was split among the nine clans, who became the bloodlines.', '{"bloodline":"None"}'::jsonb),
    ('Prince of Demons', ARRAY['prince of demons', 'prince of demons (sparda)'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Villains and demons', 'Alive', 'Killed by Agnus and Silas in the second demon war. The names “Vorrax” and “Sparda” are unconfirmed.', '{"bloodline":"Demon"}'::jsonb),
    ('Windy', ARRAY['windy'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'The wind Ethan talks to.', '{"bloodline":"None"}'::jsonb),
    ('Tareq', ARRAY['tareq'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Taken through the mall’s fourth-floor glass by the infected Arzuna.', '{"bloodline":"None"}'::jsonb),
    ('The Ringmaster', ARRAY['the ringmaster'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'The circus master in Orion’s origin.', '{"bloodline":"None"}'::jsonb),
    ('The Stalker', ARRAY['the stalker'], ARRAY['project voren'], ARRAY['Project Voren'], ARRAY[]::text[], 'Others', 'Alive', 'A former DEW experiment, a beast and demonic hybrid mutant who escaped. Born fragile and kind; Saya was his only connection.', '{"bloodline":"None"}'::jsonb),
    ('Niharo’s parents and sister', ARRAY['niharo''s parents and sister'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Old Order scientists who helped Freya hatch Arthur, and Niharo’s mute sister; killed by a mob in 1692.', '{"bloodline":"None"}'::jsonb),
    ('Agnus’s wife and daughter', ARRAY['agnus''s wife and daughter'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Kept alive as Asetra’s puppets; ended by Zayn in Season 2.', '{"bloodline":"El-Mansur"}'::jsonb),
    ('Damian’s father', ARRAY['damian''s father'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Performed the ritual that turned Aldercrest abilities, and Damian’s own potential, into cards.', '{"bloodline":"Aldercrest"}'::jsonb),
    ('Grace’s brother', ARRAY['grace''s brother'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Gave Grace the ring Derek brings back from the mall.', '{"bloodline":"None"}'::jsonb),
    ('Ethan’s father', ARRAY['ethan''s father'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'A police officer (RAB) from Bangladesh who outranked Agnus.', '{"bloodline":"None"}'::jsonb),
    ('Ethan’s elder brother', ARRAY['ethan''s elder brother'], ARRAY[]::text[], ARRAY[]::text[], ARRAY[]::text[], 'Others', 'Alive', 'Tormented Ethan in childhood.', '{"bloodline":"None"}'::jsonb),
    ('Kaelor Ashvane', ARRAY['kaelor ashvane'], ARRAY['the oath-warden'], ARRAY['The Oath-Warden'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Neurotoxic venom that paralyzes rather than destroys. He telegraphs every strike with a glowing hood-pulse around his arm: the warning means negotiation is over. The last ambassador to the Dragon Court.', '{"bloodline":"Cobra Houses (Indian Cobra)"}'::jsonb),
    ('Velmora Ishtaan', ARRAY['velmora ishtaan'], ARRAY['the veiled regent'], ARRAY['The Veiled Regent'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Dual neurotoxic and cytotoxic venom, but she almost never fights. Her intelligence network, the Watching Eye, dismantles threats before they arrive. The Beast Realm’s de facto highest civil authority.', '{"bloodline":"Cobra Houses (Monocled Cobra)"}'::jsonb),
    ('Ophirion Drakhar', ARRAY['ophirion drakhar'], ARRAY['the hollow crown'], ARRAY['The Hollow Crown'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. A towering apex snake-eater with a venom payload that could kill an elephant, who fights at full height. Offered the crown because the houses couldn’t safely oppose him.', '{"bloodline":"King Cobra (belongs to no house)"}'::jsonb),
    ('Sethan Vael', ARRAY['sethan vael'], ARRAY['the banded judge'], ARRAY['The Banded Judge'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Passive until he switches, then controlled neurotoxic sequences that disable motor functions in order. A Dragon Order-trained judge whose own law was exploited to destroy Hollowreed.', '{"bloodline":"Krait Blood (Banded Krait)"}'::jsonb),
    ('Viresh Kothar', ARRAY['viresh kothar'], ARRAY['the silent bite'], ARRAY['The Silent Bite'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Venom no one can predict a treatment for, and preparation so thorough the fight is the last step. The first to document the Viper Covenant, now working outside the system.', '{"bloodline":"Krait Blood (Wall’s Krait)"}'::jsonb),
    ('Sulhan Nightveil', ARRAY['sulhan nightveil'], ARRAY['the painless death'], ARRAY['The Painless Death'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. A painless, progressively paralyzing venom. A former healer of the krait medical order who could make dying feel like release.', '{"bloodline":"Krait Blood (Common Krait)"}'::jsonb),
    ('Ravek Stillfang', ARRAY['ravek stillfang'], ARRAY['the patient blade'], ARRAY['The Patient Blade'], ARRAY[]::text[], 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Hemotoxic venom that turns the victim’s own blood against them, a figure-eight striking stance, and a viper’s heat sense that reads what every being desires.', '{"bloodline":"Viper Covenant (Russell’s Viper)"}'::jsonb)
    ) AS v(nm, cands, title_keys, titles, retired, rl, st, ds, facts)
  LOOP
    target := NULL;
    db_canon := NULL;
    IF to_regclass('public.entity_name_aliases') IS NOT NULL THEN
      SELECT a.canonical_name INTO db_canon FROM public.entity_name_aliases a
       WHERE a.alias_norm = pg_temp.scu_norm(r.nm);
    END IF;

    SELECT e.id, e.name INTO target, target_name
      FROM public.entities e
     WHERE e.kind = 'character'
       AND (pg_temp.scu_norm(e.name) = ANY (r.cands)
            OR pg_temp.scu_norm(e.name) = pg_temp.scu_norm(db_canon)
            OR pg_temp.scu_norm(e.name) = ANY (r.title_keys))
     ORDER BY (pg_temp.scu_norm(e.name) = pg_temp.scu_norm(r.nm)) DESC,
              (pg_temp.scu_norm(e.name) = ANY (r.cands)) DESC,
              (pg_temp.scu_norm(e.name) = pg_temp.scu_norm(db_canon)) DESC,
              e.created_at
     LIMIT 1;

    IF target IS NULL THEN
      BEGIN
        INSERT INTO public.entities (kind, name, alias, role, status, description, stats)
        VALUES ('character', r.nm, nullif(array_to_string(r.titles, ' · '), ''), nullif(r.rl, ''),
                r.st, r.ds, r.facts);
      EXCEPTION WHEN others THEN
        RAISE NOTICE 'SCU story dataset: skipped "%": %', r.nm, SQLERRM;
      END;
      CONTINUE;
    END IF;

    SELECT e.alias, e.description, e.role, e.status,
           CASE WHEN jsonb_typeof(e.stats) = 'object' THEN e.stats ELSE '{}'::jsonb END,
           coalesce(e.locked_fields, '{}')
      INTO cur_alias, cur_desc, cur_role, cur_status, cur_stats, locked
      FROM public.entities e WHERE e.id = target;

    -- Fill empty fields with canon text.
    IF btrim(coalesce(cur_desc, '')) = '' AND r.ds <> '' AND NOT ('description' = ANY (locked)) THEN
      UPDATE public.entities SET description = r.ds WHERE id = target;
    END IF;
    IF btrim(coalesce(cur_role, '')) = '' AND r.rl <> '' AND NOT ('role' = ANY (locked)) THEN
      UPDATE public.entities SET role = r.rl WHERE id = target;
    END IF;
    IF NOT ('stats' = ANY (locked)) AND (r.facts || cur_stats) IS DISTINCT FROM cur_stats THEN
      -- existing keys win (jsonb ||): only missing real_name / bloodline are added
      UPDATE public.entities SET stats = r.facts || cur_stats WHERE id = target;
    END IF;

    -- Status: the canon's alive/dead wins unless staff locked it.
    IF NOT ('status' = ANY (locked)) AND cur_status IS DISTINCT FROM r.st THEN
      UPDATE public.entities SET status = r.st WHERE id = target;
    END IF;

    -- Titles: drop retired titles, append missing canon titles (order of the rest kept).
    IF NOT ('alias' = ANY (locked)) THEN
      IF cur_alias IS NOT NULL AND cardinality(r.retired) > 0 THEN
        SELECT array_agg(btrim(p) ORDER BY o) INTO parts
          FROM unnest(regexp_split_to_array(cur_alias, '\s*·\s*')) WITH ORDINALITY AS t(p, o)
         WHERE btrim(p) <> ''
           AND NOT (pg_temp.scu_title_key(p) = ANY (
                 SELECT pg_temp.scu_title_key(x) FROM unnest(r.retired) AS x));
        cur_alias := nullif(array_to_string(coalesce(parts, '{}'), ' · '), '');
      END IF;
      FOREACH add_title IN ARRAY r.titles LOOP
        CONTINUE WHEN add_title IS NULL OR btrim(add_title) = '';
        CONTINUE WHEN pg_temp.scu_norm(add_title) = pg_temp.scu_norm(target_name);
        CONTINUE WHEN cur_alias IS NOT NULL AND pg_temp.scu_title_key(add_title) = ANY (
          SELECT pg_temp.scu_title_key(x) FROM unnest(regexp_split_to_array(cur_alias, '\s*[·,]\s*')) AS x);
        cur_alias := CASE WHEN cur_alias IS NULL OR btrim(cur_alias) = ''
                          THEN btrim(add_title) ELSE cur_alias || ' · ' || btrim(add_title) END;
      END LOOP;
      UPDATE public.entities SET alias = cur_alias
       WHERE id = target AND alias IS DISTINCT FROM cur_alias;
    END IF;
  END LOOP;
END $$;

-- Codex story edits are shared story data: staff (admins and moderators) may save them.
DROP POLICY IF EXISTS "staff insert shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff update shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff delete shared app_settings" ON public.app_settings;
CREATE POLICY "staff insert shared app_settings" ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (public.is_staff(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'nexus_symbol_presentation', 'codex_edits'));
CREATE POLICY "staff update shared app_settings" ON public.app_settings FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'nexus_symbol_presentation', 'codex_edits'))
  WITH CHECK (public.is_staff(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'nexus_symbol_presentation', 'codex_edits'));
CREATE POLICY "staff delete shared app_settings" ON public.app_settings FOR DELETE TO authenticated
  USING (public.is_staff(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'nexus_symbol_presentation', 'codex_edits'));

-- Live sync: publish the story tables to Supabase Realtime (RLS still decides who receives rows).
DO $$
DECLARE t text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    RETURN;
  END IF;
  FOREACH t IN ARRAY ARRAY['entities', 'character_abilities', 'entity_relations', 'entity_memberships',
                           'series', 'series_characters', 'timeline_events', 'lore_notes', 'app_settings'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL AND NOT EXISTS (
         SELECT 1 FROM pg_publication_tables
          WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      EXCEPTION WHEN others THEN
        RAISE NOTICE 'Realtime: could not publish %: %', t, SQLERRM;
      END;
    END IF;
  END LOOP;
END $$;
