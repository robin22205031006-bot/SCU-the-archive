-- 0017_lore_update_11_dec.sql
-- SCU lore update of 10-11 Dec 2026 (lore-dec/CHANGE_LIST.md, all changes approved by Robin;
-- 11 Dec files are canon over 10 Dec ones). Idempotent and merge-safe, like 0014:
--  * cast rows whose title, text or group changed in src/lib/scu-cast.ts, and the new cast
--    characters, are merged by exact name, the app's alias key or entity_name_aliases;
--    cards are never deleted and locked fields are never touched;
--  * a description or "SCU Cast chart" lore note that still holds the old chart text is
--    replaced by the new text; otherwise the new text is added as a lore note once;
--  * superseded titles (e.g. "The Paleborn", "Arcane Tactician", "Leader of The Unwritten")
--    are removed from alias and the new title parts appended, unless alias is locked;
--  * seed rows from 0006/0011/0012 that the new canon corrects are fixed only while they
--    still hold the seeded value, so staff edits win.

-- 1. Aliases: the Forgotten Ones are not the Hidden Ones (Zaan built and named the Hidden Ones).
DO $$
BEGIN
  IF to_regclass('public.entity_name_aliases') IS NOT NULL THEN
    DELETE FROM public.entity_name_aliases
     WHERE alias_norm = 'the forgotten ones' AND lower(canonical_name) = 'hidden ones';
    INSERT INTO public.entity_name_aliases (alias_norm, canonical_name) VALUES
      ('agnus el-mansur', 'altan el-mansur'),
      ('lucen vale', 'lucan vale')
    ON CONFLICT (alias_norm) DO NOTHING;
  END IF;
END $$;

-- 2. Cast merge (new and changed rows).
DO $$
DECLARE
  r record;
  target uuid;
  target_name text;
  cur_alias text;
  cur_desc text;
  cur_role text;
  locked text[];
  add_alias text;
  db_canon text;
  parts text[];
  n int;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('Ethan', 'ethan', 'Gale Warden, Wind Guardian (never rules), Sky Guardian', 'Sentinels', 'Alive', 'Wind that surges with emotion, strongest when he protects someone. Wind Guardian mode manifests for the first time in the final fight against Isaac. His father, a police officer (RAB) from Bangladesh, outranked Agnus; an elder brother tormented him; his maternal grandfather, a great tactician, knew Arashi. Eldrich’s childhood ritual made the alter-ego persona the host of the blood.', 'Gale Warden', 'Wind that surges with emotion, strongest when he protects someone. Wind Guardian mode manifests for the first time in the final fight against Isaac.', 'Sentinels'),
    ('Elizah', 'elizah', 'Omen', 'Sentinels', 'Alive', 'Refined blood art inherited from Khalid’s line, driven by technique and survival rather than malice. Ethan’s other self. In Season 4 he walks to Khalid knowing he will die, after giving Damian and Valeria Khalid’s secrets: his personas, his clone bodies and how to end him. His death opens the way for Valeria. At the Redline 1 ending Damian puts his soul into Ethan’s dead body. In Between Worlds 2 Grace’s Judgement rules him an anomaly and removes him; he does not resist, and Ethan recreates him. Ethan can recreate him from zero; if Ethan dies, Elizah survives only in a host body.', 'Omen', 'Refined blood art inherited from Khalid’s line, driven by technique and survival rather than malice. Ethan’s other self.', 'Sentinels'),
    ('Zayn Hayes', 'zayn hayes', 'Duskblade, Black Knight', 'Sentinels', 'Alive', 'Astrapo-Electrokinesis: electricity, lightning and thunder. Red lightning (Crimson Astrapo), inherited from Dorian, as his execution mode. Near the end of Season 1 he tells David he is his brother, and after Ethan’s fall he leads the Sentinels with Xinea. In Season 2 he kills Agnus and ends his puppeted mother and sister. In Season 5 his lightning revives Weston: “Welcome back, Velocity Beast.”', 'Duskblade, Black Knight', 'Astrapo-Electrokinesis: electricity, lightning and thunder. Red lightning (Crimson Astrapo), inherited from Dorian, as his execution mode.', 'Sentinels'),
    ('Xinea', 'xinea', 'Nyxia, Nyxia Prime', 'Sentinels', 'Alive', 'Aether Dominion: control of the layer between matter and soul. Phasing, soul-touch and void erasure. Her early healing and fire were leaks of Aether. Destroying Asetra in Season 3 costs her her power, and Grace’s Judgement Reversal restores it in Season 5. After Season 5 and before Redline she gives up her power, using Ayaan’s tech and an Aether siphon stone. As a child she was spared by Arashi, who refused the Nullborn order to kill her. In Between Worlds 2, at Aethmos, she receives Grace’s signal but is not ready to help the heroes, until Asetra inspires her and tells her why she is the Balance host. Her Aether, which can pierce any matter, even the void itself, finds Grace’s location, and in Nyxia form she rescues Tedmond and Grace from the void.', 'Nyxia', 'Aether Dominion: control of the layer between matter and soul. Phasing, soul-touch and void erasure. Her early healing and fire were leaks of Aether.', 'Sentinels'),
    ('Valeria', 'valeria', 'Ravenblade', 'Redline', 'Alive', 'Peak human assassin: Shadow Step, silent movement and the finest sword in the SCU. An incorruptible mind. Later wields Kara Yazgı. Underworld killers call her “Anna”. She entrusts Kara Yazgı to Saya at the end of the Sentinels series, before the Mateo fight, and can still borrow it. Invited to Redline, she never joins. She builds the Obsidians at the end of Redline 2.', 'Ravenblade', 'Peak human assassin: Shadow Step, silent movement and the finest sword in the SCU. An incorruptible mind. Later wields Kara Yazgı.', 'Redline'),
    ('Nilanjona', 'nilanjona', 'Velonda, Water Guardian (Aqua Guardian)', 'Sentinels', 'Alive', 'Hydrokinesis: water’s flow, pressure and state. Stronger near water and with a calm mind. Accepts the Water Guardian’s path. Called “Nila”. Cryokinesis as the Water Guardian. Her home is Saidpur; her mother Aleya is the previous Water Guardian and her grandmother is Saery. She defeats her stepmother in Season 2, accepts the guardianship in Season 4 and returns with ice in Season 5.', 'Velonda', 'Hydrokinesis: water’s flow, pressure and state. Stronger near water and with a calm mind. Accepts the Water Guardian’s path.', 'Sentinels'),
    ('Grace', 'grace', 'Bearer of Athena’s Judgement', 'Sentinels', 'Alive', 'Divine Healing (Aegis of Mercy) and Athena’s Judgement, the Golden Eye: a court that weighs absolute moral weight. Holder of the light core. Her Judgement is defensive, with an offensive side too. In the Golden Court nobody can use abilities, Grace included; a proven charge strips abilities for a period, and a wrong charge punishes Grace. In Season 5 her Judgement Reversal returns Nyxia’s Aether, at the cost of her full Judgement. In Between Worlds 2 Isaac voids her first. There, in an inspiring moment, she sees the first Judgement bearer, who inspires her to use the ability she believed no longer existed in her. It still does: she is its holder, which is why she is the other half of the Balance, alongside Xinea. When she uses it, it connects with Xinea, whose Aether finds her; Xinea, in Nyxia form, rescues her and Tedmond from the void. She rules Elizah an anomaly and restores Ethan at no cost to herself.', 'Bearer of Athena’s Judgement', 'Divine Healing (Aegis of Mercy) and Athena’s Judgement, the Golden Eye: a court that weighs absolute moral weight. Holder of the light core.', 'Sentinels'),
    ('Weston Hale', 'weston hale', 'Velocity Beast', 'Sentinels', 'Alive', 'White Lightning Drive: kinetic speed that stacks momentum and exists only while he moves. His white lightning also lets him time run. Dimensional running comes later through Ayaan’s tech, and each use ages him; Ayaan’s panther-type nano suit lets him survive his own output. Revived by Zayn’s lightning in Season 5, with no sacrifice.', '', 'White Lightning Drive: kinetic speed that stacks momentum and exists only while he moves.', 'Sentinels'),
    ('Damian Brown', 'damian brown', 'The Card Mage', 'Redline', 'Alive', 'Strategy and Aldercrest spellcasting. His magic works through cards: preserved Aldercrest abilities, stored by his father’s ritual. The King card holds a copy of Eldrich’s hybrid ability. Domains, including the “Black Box”, and pact summoning of the legends.', 'Arcane Tactician', 'Strategy and Aldercrest spellcasting.', 'Redline'),
    ('Rowan Colloway', 'rowan colloway', 'Red Saint', 'Sentinels', 'Alive', 'Red Flame Fist and super strength, then the Duskmoor flame, then earth. Defeats Silas, and beats Arthur alone in Season 4 Episode 11, where his Duskmoor Blue Flame awakens. His earth in Season 5 comes from his own hard work, not from Tedmond or any bloodline; no other Duskmoor has had it.', 'Red Saint', 'Red Flame Fist and super strength, then the Duskmoor flame, then earth.', 'Sentinels'),
    ('Ayaan Siddique', 'ayaan siddique', 'Echogrim', 'Redline', 'Alive', 'Tech genius and tech support. His mind is his weapon, the seed of Echogrim. Formerly “the man in the chair”. Redline’s commanding lead with Samuel. He builds Weston’s suit and the tech behind Weston’s dimensional running, and after Season 5 upgrades with Alt David’s world tech.', '', 'Tech genius and tech support. His mind is his weapon, the seed of Echogrim.', 'Redline'),
    ('Samuel Sterling', 'samuel sterling', 'Ghost-01', 'Redline', 'Alive', 'Peak-human super-soldier with no powers: Ghost Sense awareness, extreme endurance, a hardened tie as a weapon, and anything else as a weapon. His punch on the way out of DEW gives Stitch his nose scar. His leak starts DEW’s exposure, and the Storm Rebellion follows. Redline’s commanding lead with Ayaan, absent in Redline 2. After Corvani’s death he ends 11 leaders and officers tied to the seven families.', 'Ghost-01', 'Peak-human super-soldier with no powers: Ghost Sense awareness, extreme endurance, a hardened tie as a weapon, and anything else as a weapon.', 'Redline'),
    ('Maliha', 'maliha', '', 'Sentinels', 'Alive', 'Healing and hand-to-hand combat. Arzuna captures her in Season 2. She stands beside Alt David in Season 4, and Arzuna ends her with the Lament Bite in Season 5.', '', 'Healing and hand-to-hand combat.', 'Sentinels'),
    ('Nur', 'nur', '', 'Sentinels', 'Alive', 'Blood Magic that fuels, summons, binds and extends life, which he refuses to use. Carries Iqaris’s soul essence. He leads the next-generation demon-realm arc before Between Worlds (its name is open; it is not “Sentinels 2”). He refuses to believe Ethan is dead.', '', 'Blood Magic that fuels, summons, binds and extends life, which he refuses to use. Carries Iqaris’s soul essence.', 'Sentinels'),
    ('Derek Miles', 'derek miles', 'Vanguard-X', 'Redline', 'Alive', 'The first Ichor subject: human strength and speed at full output, faster recovery, and the Vanguard Pistol. Shot at the mall bringing back Grace’s ring, then taken by DEW; Nullborn spies hid Anthony’s essence in his chip, which stays active until Season 3. Back as a hero in Season 5. In Redline he is acting commander, and later replaces Ghost as a Redline leader.', 'Vanguard-X', 'The first Ichor subject: human strength and speed at full output, faster recovery, and the Vanguard Pistol.', 'Redline'),
    ('Dorian Cross', 'dorian cross', 'The Red Lightning', 'Legends and history', 'Legend', 'Red lightning, the last carrier of it, which disrupts blood art. Elite battle IQ.', '', 'Red lightning, the last carrier of it, which disrupts blood art. Elite battle IQ.', 'Legends and history'),
    ('Eldrich Aldercrest', 'eldrich aldercrest', 'The Warden', 'Legends and history', 'Legend', 'Aldercrest magic. Cursed by Khalid. Born 1494, son of Steven. Khalid curses him half-demonic right after 1516. He leads the second-demon-war team, performs Ethan’s childhood ritual and mentors Damian. Khalid kills him at the graves in Season 3.', '', 'Aldercrest magic. Cursed by Khalid.', 'Legends and history'),
    ('Norman', 'norman', 'The Paleborne', 'Villains and demons', 'Alive', 'Cursed vampire: strength, speed, regeneration, predator senses, partial shapeshifting and mass nightmare control. Cursed around 1515 in a solo fight, and absent from the 1516 battle. His infected army causes the mall outbreak before Season 1. Executed by Zayn in Season 2.', 'The Paleborn', 'Cursed vampire: strength, speed, regeneration, predator senses, partial shapeshifting and mass nightmare control.', 'Villains and demons'),
    ('Altan El-Mansur', 'altan el-mansur', 'Dread Walker', 'Legends and history', 'Legend', 'Qahr al-Wujud, making existence obey his will, and the Call of Sharpness, blades as authority. Gladiokinesis names his blades of ordered authority. Born in the 1970s (est.); in public a police officer, junior to Ethan’s father. One of the second-demon-war four (about 1990–2004): with Silas he kills the Prince of Demons and breaks Diablo. Zayn kills him in Season 2, and Damian summons him back in Between Worlds 2.', 'Dread Walker', 'Qahr al-Wujud, making existence obey his will, and the Call of Sharpness, blades as authority.', 'Legends and history'),
    ('Silas Duskmoor', 'silas duskmoor', 'Seraph of the Ash, Dragon Slayer', 'Legends and history', 'Legend', 'The Blue Flame, which burns only corrupted souls. Explosive, full-commitment fighting. Mara’s brother. He hunts Pristine in 1517–1520, and is half of the second-demon-war duo with Agnus. Beaten by Rowan, then killed by Arthur near the end of Season 3. Summoned in Between Worlds 2.', 'Seraph of the Ash, Dragon Slayer', 'The Blue Flame, which burns only corrupted souls. Explosive, full-commitment fighting.', 'Legends and history'),
    ('Marcello Corvani', 'marcello corvani', 'The Whale', 'Redline', 'Alive', 'No powers: stubbornness, leadership and mercy. Founded Redline’s team. Born about 1970 (est.) and raised by Stitch. He loses an eye to Alt David in the pocket dimension in 2005, leaves it with Aeric at the Season 1 finale, and directs Redline. Killed mid-Redline 2 by the third seven-families leader, whom he had spared.', 'The Whale', 'No powers: stubbornness, leadership and mercy. Founded Redline’s team.', 'Redline'),
    ('Kensho Arashi', 'kensho arashi', 'Blind Blade', 'Kara and Kurohana', 'Alive', 'Blind swordsmanship that keeps improving. Taught Valeria’s sword philosophy and trained Mashiho. Born 1979. As a Nullborn leader he refused to kill the child Xinea and left the order. Killed from behind by Sloth in a Bloodline arc.', 'Blind Blade', 'Blind swordsmanship that keeps improving. Taught Valeria’s sword philosophy and trained Mashiho.', 'Kara and Kurohana'),
    ('Anna', 'anna al-ahd', 'Anna la Sarta', 'Legends and history', 'Legend', 'Peak human. Faced super beings without fear and won. Her ancestral sword passes through chosen heirs. Guardian of Kara Yazgı: she found it and did not forge it. Killed by Khalid around 1460, crucified to open the seal, without the sword.', 'Anna la Sarta', 'Peak human. Faced super beings without fear and won. Her ancestral sword passes through chosen heirs.', 'Legends and history'),
    ('Issabela', 'issabela al-ahd', 'Zaynab', 'Legends and history', 'Legend', 'Led the Nullborn Rome cell; later a detached assassin. She spares Piedro, marries him and retires; dies around 1511 at seventy.', 'Zaynab', 'Led the Nullborn Rome cell; later a detached assassin.', 'Legends and history'),
    ('Stitch', 'stitch', 'Major General', 'Villains and demons', 'Alive', 'HWKS veteran and strategist who co-founded ECAP and turned the Old Order into DEW.', '', 'HWKS veteran and strategist who co-founded ECAP and turned the Old Order into DEW.', 'Villains and demons'),
    ('Ramiz Al-Ahd', 'ramiz al-ahd', '', 'Legends and history', 'Legend', 'Nullborn spy and Architect Cube guardian. Father of Anna and Issabela. Dies in Rome to a Borgia spear (about 1455–58), passing Khalid the pendant.', '', 'Nullborn spy and Architect Cube guardian. Father of Anna and Issabela.', 'Legends and history'),
    ('Pristine', 'elizabeth pristine', 'Prismorph', 'Villains and demons', 'Alive', 'Prismorph: real-time adaptive shapeshifting, speed over force. Twin Ascension when both bloodlines awaken. Born 1498.', 'Prismorph', 'Prismorph: real-time adaptive shapeshifting, speed over force. Twin Ascension when both bloodlines awaken.', 'Villains and demons'),
    ('Gabriel', 'gabriel', '', 'Villains and demons', 'Alive', 'Dragon. Freya’s husband. Out of pride he spread the 1468 rumor that he had ended Tedmond. He threw baby Pristine from a mountain, and abandoned Freya after 1692.', '', 'Dragon.', 'Villains and demons'),
    ('Freya', 'freya', 'The Dragon Mother', 'Legends and history', 'Legend', 'Dragon, once a near-undefeated hero of the beast realm. A higher dragon who can birth special dragons. Gabriel’s wife, and mother of Arthur (hatched 1692) and of Pristine (born 1498, by Khalid). Killed by Khalid after 1692.', 'Queen of Destruction', 'Dragon, once a near-undefeated hero of the beast realm.', 'Legends and history'),
    ('Niharo', 'niharo', 'Hell Walker', 'Villains and demons', 'Alive', 'Omni-Ergon: absorbs, stores, converts and releases any energy, as the vessel of all elements. Fire and flame, awakened at ten, and a flaming monkey-king mask. In Season 2 he leads the New Sentinels under another name.', 'Hell Walker', 'Omni-Ergon: absorbs, stores, converts and releases any energy, as the vessel of all elements.', 'Villains and demons'),
    ('Alt Zayn', 'alt zayn', '', 'Alternate timeline', 'Alive', 'The alternate Zayn, manipulated by Asetra. Manipulated into fighting that universe’s Ethan, and died: “If it exists, I will find it…”', '', 'The alternate Zayn, manipulated by Asetra.', 'Alternate timeline'),
    ('Alt Xinea', 'alt xinea', '', 'Alternate timeline', 'Alive', 'The alternate Xinea: Prime Nyxia of Earth Prime. She took Asetra’s test, didn’t use her power when attacked, and died.', '', 'The alternate Xinea.', 'Alternate timeline'),
    ('Alt David', 'alter david', 'Leader of the Covenant', 'Alternate timeline', 'Alive', 'Architect of the Covenant, using Ethereal Splicing and the Aether siphon stone. He took Corvani’s eye in 2005, killed Stitch (end of Season 2 / start of Season 3) and Aeric (end of Season 4), stopped Arashi, and held Alt Weston prisoner.', 'Leader of the Covenant', 'Architect of the Covenant, using Ethereal Splicing and the Aether siphon stone.', 'Alternate timeline'),
    ('Evan Grant', 'evan grant', '', 'Redline', 'Alive', 'A Redline core team member.', '', '', 'Others'),
    ('Tedmond Duskmoor', 'tedmond duskmoor', 'The Dragon Hunter', 'Legends and history', 'Legend', 'The Blue Flame and raw skill. Spirit and dragon blood let him outlive normal humans. He fought Diablo only once, in 1508–1512. Khalid’s blood mark fails on him, because of the Duskmoor spirit genes. His children are Silas and Mara. Alive in the void until Xinea, in Nyxia form, rescues him and Grace in Between Worlds 2; Damian’s summoning of the legends fails on him, because he isn’t dead.', 'Dragon Slayer', 'The Blue Flame and raw skill. Spirit and dragon blood let him outlive normal humans.', 'Legends and history'),
    ('Khalid', 'khalid', 'Kelvan', 'Villains and demons', 'Alive', 'Abyssal Blood Dominion, living, corrupting blood, and Umbrakinesis, demonic shadow control. Curses through blood, which fail on Duskmoors. Personas that can each make a strong clone of themselves. Weakened for centuries by Dorian’s red lightning. He staged the loss of his own right arm.', 'Kelvan', 'Abyssal Blood Dominion, living, corrupting blood, and Umbrakinesis, demonic shadow control.', 'Villains and demons'),
    ('Asetra', 'asetra', 'The Sealed Balance (human name Jessy)', 'Villains and demons', 'Alive', 'Atomokinesis, omniscience, oneirokinesis and psychological dominion. The most powerful being in the SCU. Her soul occupied Shina’s body, and her destruction in Season 3 frees Shina. Once she and the first Judgement bearer were together, but couldn’t help each other.', 'Formerly Jessy', 'Atomokinesis, omniscience, oneirokinesis and psychological dominion. The most powerful being in the SCU.', 'Villains and demons'),
    ('Isaac Ezekiel', 'isaac ezekiel', '', 'Villains and demons', 'Alive', 'Genius intellect, technology and magic learned through sleep time jumps. Opens the void and jumps through time. A scar through his cheek from the bullet that killed Mira, and a mask he is never unmasked from.', 'Leader of The Unwritten', 'Genius intellect, technology and magic learned through sleep time jumps. Opens the void and jumps through time.', 'Villains and demons'),
    ('Mephisto', 'mephisto', 'The Deal-Maker', 'Villains and demons', 'Alive', 'Contracts. He never lies, only chooses which truths to tell. Also called Maphistoe (one entity).', 'The Deal-Maker', 'Contracts. He never lies, only chooses which truths to tell.', 'Villains and demons'),
    ('Diablo', 'diablo', 'Right Hand of the Devil', 'Villains and demons', 'Alive', 'Invades in the first demon war (1508–1512); scarred and drained in the second.', 'Demon King', 'Led the Diablo Wars.', 'Villains and demons'),
    ('Malachar', 'malachar', '', 'Villains and demons', 'Alive', 'Unconfirmed: whether Malachar exists is still Robin’s call. Strategy and calculation.', 'Right Hand of the Devil', 'Strategy and calculation.', 'Villains and demons'),
    ('Zaan al-Murad', 'zaan', 'The Cursed Prodigy, the First Sentinel', 'Legends and history', 'Legend', 'Revival science, blood regeneration, berserk strength and speed. The original, instinctive Sanguine Shift user. Sealed in Nytheris’s forest. In Season 3, on no team, he finds and teaches the amnesiac Ethan. He dies with Shina in Season 4.', 'The Cursed Prodigy', 'Revival science, blood regeneration, berserk strength and speed.', 'Legends and history'),
    ('Shina Nasrin', 'shina nasrin', '', 'Legends and history', 'Legend', 'Zaan’s love. She dies with Zaan in Season 4.', '', 'Zaan’s love.', 'Legends and history'),
    ('Raisa bint Khalid', 'raisa bint khalid', '', 'Legends and history', 'Legend', 'Time-based revival research. She dies in the broken revival ritual (1454/55).', '', 'Time-based revival research.', 'Legends and history'),
    ('Aeric Valenheart', 'aeric valenheart', 'The Cursesmith', 'Kara and Kurohana', 'Alive', 'Cursed weapon crafting. Forged Kara Yazgı. He falls into the pocket dimension in 1354 and stays there twice. One of the second-demon-war four. Anna found and guarded Kara Yazgı. He leaves the pocket dimension with Corvani at the Season 1 finale, and Alt David assassinates him at the end of Season 4.', '', 'Cursed weapon crafting. Forged Kara Yazgı.', 'Kara and Kurohana'),
    ('Francisco', 'francisco', 'Nasab ibn Khalil', 'Legends and history', 'Legend', 'Nullborn operative, Khalid’s father. A triple agent for the Nullborn and the Borgia; beheaded by the Hidden Ones (about 1455).', 'Nasab ibn Khalil', 'Nullborn operative, Khalid’s father.', 'Legends and history'),
    ('Mateo Cruz', 'mateo cruz', '', 'Redline', 'Alive', 'Regeneration through cancer fused with Ichor. His body learns from every death. Formerly “Javed”. The serum fused with his cancer cells, so he ages and can die of old age. His full ability is a secret, kept on purpose. After almost three years as a mercenary, the masked Isaac hires him.', '', 'Regeneration through cancer fused with Ichor. His body learns from every death.', 'Redline'),
    ('Alistair Quinn', 'alistair quinn', 'The Smiling Man', 'Redline', 'Alive', 'Genius strategist bound by a Mephisto smile clause. Formerly Alistair Graye.', 'The Joker', 'Genius strategist bound by a Mephisto smile clause.', 'Redline'),
    ('Pride', 'pride', 'Sin of Pride', 'Kara and Kurohana', 'Alive', 'Eldest and strongest of the seven siblings. Killed by his son Mashiho.', 'Sin of Pride', 'Eldest and strongest of the seven siblings.', 'Kara and Kurohana'),
    ('Sloth', 'sloth', 'Sin of Sloth', 'Kara and Kurohana', 'Alive', 'Kills Arashi from behind; killed by Yoshiko and Kazumi.', 'Sin of Sloth', '', 'Kara and Kurohana'),
    ('Kaizen', 'kaizen', '', 'Kara and Kurohana', 'Alive', 'Pride’s son. With Isagi he hunts Mashiho, learns the truth, turns hero and joins the Obsidians.', '', '', 'Kara and Kurohana'),
    ('Isagi', 'isagi', '', 'Kara and Kurohana', 'Alive', 'Pride’s son. With Kaizen he hunts Mashiho, learns the truth, turns hero and joins the Obsidians.', '', '', 'Kara and Kurohana'),
    ('Azwar', 'azwar', '', 'Divine Beasts', 'Alive', 'A main protagonist of Divine Beasts; his friendship with Azwain is central.', '', '', 'Divine Beasts'),
    ('Azwain', 'azwain', 'Prince of the Beast Realm', 'Divine Beasts', 'Alive', 'Prince of the beast realm and a main protagonist of Divine Beasts. His search for his father, the king, leads the heroes to the human realm.', 'Prince of the Beast Realm', '', 'Divine Beasts'),
    ('The Beast King', 'the beast king', '', 'Divine Beasts', 'Alive', 'Azwain’s father. Shown as a hero, he secretly worked with the dragons to conquer every other realm; killed in the human realm by Aariz.', '', '', 'Divine Beasts'),
    ('Orion', 'orion', '', 'Divine Beasts', 'Alive', 'Taken from a circus at 16 by Corvani in the early 2000s. His ECAP task force is stranded in another realm in 2005. In Divine Beasts he is the bridge between the realms with Aariz.', '', '', 'Divine Beasts'),
    ('Saya (Divine Beasts)', 'saya (divine beasts)', '', 'Divine Beasts', 'Alive', 'Maya’s twin in Divine Beasts, and not the Redline Saya. Role open.', '', '', 'Divine Beasts'),
    ('Maya', 'maya', '', 'Divine Beasts', 'Alive', 'Saya’s twin in Divine Beasts. Role open.', '', '', 'Divine Beasts'),
    ('Graye', 'graye', '', 'Divine Beasts', 'Alive', 'A Divine Beasts character, not Alistair (once “Alistair Graye”). Role open.', '', '', 'Divine Beasts'),
    ('Mehnaz', 'mehnaz', '', 'Legends and history', 'Legend', 'Core member of the Nullborn Rome cell. Killed by Khalid as Kelvan.', '', 'Core member of the Nullborn Rome cell. Did not survive its collapse.', 'Legends and history'),
    ('Abdul', 'abdul', '', 'Legends and history', 'Legend', 'Core member of the Nullborn Rome cell. Killed by Khalid as Kelvan.', '', 'Core member of the Nullborn Rome cell. Did not survive its collapse.', 'Legends and history'),
    ('Piedro', 'piedro', '', 'Legends and history', 'Legend', 'The beggar who stole Anna’s sword. Issabela spares him; he reforms, they marry and hide the sword. Khalid beheads him at her grave (about 1511).', '', 'A beggar turned renegade who stole Anna’s sword and was corrupted by it. Killed by Khalid.', 'Legends and history'),
    ('Steven Aldercrest', 'steven aldercrest', 'The Guardian', 'Legends and history', 'Legend', 'Eldrich’s father and a Cube guardian, who passed the Architect Cube to Dorian: “Destiny needs rebellion, not perfection.” Killed by Khalid in the ambush of about 1515.', 'The Guardian', 'Eldrich’s father and a Cube guardian, who passed the Architect Cube to Dorian: “Destiny needs rebellion, not perfection.”', 'Legends and history'),
    ('Hisam', 'hisham', '', 'Legends and history', 'Legend', 'A lonely village boy Zaan befriended with his last piece of bread. Later killed by Khalid.', '', 'A lonely village boy Zaan befriended with his last piece of bread.', 'Legends and history'),
    ('Mizan', 'mizan', '', 'Legends and history', 'Legend', 'A villager Zaan befriended and meant to buy new shoes, who came with a spear and helped kill Shina and Grandma Ayesha.', '', 'A young villager who admired Zaan, who meant to buy him new shoes.', 'Legends and history'),
    ('Raijan', 'raijan', '', 'Legends and history', 'Legend', 'A villager Zaan befriended, who came with a spear and helped kill Shina and Grandma Ayesha.', '', 'A young villager who admired Zaan.', 'Legends and history'),
    ('Arashi’s wife', 'arashi''s wife', '', 'Kara and Kurohana', 'Alive', 'Assaulted by Lust and threatened into silence by the brothers; mother of Yoshiko and Kazumi. Paralysed; granted death by her daughters.', '', 'Assaulted by Lust and threatened into silence by the brothers; mother of Yoshiko and Kazumi.', 'Kara and Kurohana'),
    ('The Sky Guardian', 'the sky guardian', '', 'Legends and history', 'Legend', 'The upper guardianship, one of the two with Nature, that Ethan takes after ending Isaac. No Sky Guardian is destroyed in Season 5.', '', 'Destroyed in Season 5 by the integrated Ethan and Elizah.', 'Villains and demons'),
    ('Lucan Vale', 'lucan vale', 'The Godspeed Anomaly', 'Villains and demons', 'Alive', 'Product of DEW’s Velocity Genome Program: Alt Weston’s clone. Fights Weston and Zayn in Season 2.', 'The Godspeed Anomaly', 'Product of DEW’s Velocity Genome Program, tied to Alt Weston’s cloning.', 'Villains and demons'),
    ('Corvani’s son', 'corvani''s son', '', 'Redline', 'Alive', 'His adopted son, a primary-school boy, secretly guarded by Redline and Valeria after his father’s death.', '', 'A primary-school boy, secretly guarded by Redline and Valeria after his father’s death.', 'Redline'),
    ('Ernesto Cruz', 'ernesto cruz', '', 'Others', 'Alive', 'Mateo’s father, a businessman who raised him alone. Framed and ruined by Ricardo Salcedo, paralysed, he dies trying to peel an orange for his son.', '', '', ''),
    ('Rosario', 'rosario', '', 'Others', 'Alive', 'Mateo’s mother, who died when he was a baby.', '', '', ''),
    ('Tomás Herrera', 'tomás herrera', '', 'Others', 'Alive', 'Mateo’s best friend; dies in a road accident.', '', '', ''),
    ('Lucía', 'lucía', '', 'Others', 'Alive', 'Mateo’s girlfriend. She leaves after the smoking scene, before Ernesto’s death; her birthday watch is still on his wrist.', '', '', ''),
    ('Ricardo Salcedo', 'ricardo salcedo', '', 'Villains and demons', 'Alive', 'Ernesto’s partner, who betrays and frames him.', '', '', ''),
    ('Señor Ibarra', 'señor ibarra', '', 'Others', 'Alive', 'The strict warehouse boss who lets Mateo go.', '', '', ''),
    ('Quiroga', 'quiroga', '', 'Others', 'Alive', 'The warehouse coworker who stands up for Mateo.', '', '', ''),
    ('Doña Inés', 'doña inés', '', 'Others', 'Alive', 'Ernesto’s carer.', '', '', ''),
    ('Valdés', 'valdés', 'The bread woman', 'Others', 'Alive', 'The baker who sends Mateo running home.', '', '', ''),
    ('Iker', 'iker', '', 'Others', 'Alive', 'Mateo’s rival.', '', '', ''),
    ('Dr Fabián Montero', 'dr fabián montero', '', 'Others', 'Alive', 'The DEW-connected doctor whose daughter Mateo saves.', '', '', ''),
    ('Paloma', 'paloma', '', 'Others', 'Alive', 'Dr Montero’s daughter, saved by Mateo.', '', '', ''),
    ('Aleya', 'aleya', '', 'Others', 'Alive', 'Nilanjona’s mother, and the previous Water Guardian.', '', '', ''),
    ('Saery', 'saery', '', 'Others', 'Alive', 'Nilanjona’s grandmother, the only one who truly loved her. Her “cure” sends Nilanjona to her destiny.', '', '', ''),
    ('Nilanjona’s stepmother', 'nilanjona''s stepmother', '', 'Villains and demons', 'Alive', 'The cruel stepmother who tortured Nilanjona. Defeated by Nilanjona and her mother in Season 2.', '', '', ''),
    ('The man from the mountain', 'the man from the mountain', '', 'Others', 'Alive', 'A weak but brave man who tries to “save” Nilanjona on the mountain, and whom she saves instead. Her future love.', '', '', ''),
    ('The Judgement bearer', 'the judgement bearer', '', 'Legends and history', 'Legend', 'The first bearer of Athena’s Judgement and Asetra’s partner, killed by humans around 380 BC. In Between Worlds 2 Grace sees him in the void, and he inspires her to use the Judgement again.', '', '', ''),
    ('The Architect', 'the architect', '', 'Legends and history', 'Legend', 'The creator, the god. The Architect Cube was split among the nine clans, who became the bloodlines.', '', '', ''),
    ('Prince of Demons', 'prince of demons (sparda)', '', 'Villains and demons', 'Alive', 'Killed by Agnus and Silas in the second demon war. The names “Vorrax” and “Sparda” are unconfirmed.', '', '', ''),
    ('Windy', 'windy', '', 'Others', 'Alive', 'The wind Ethan talks to.', '', '', ''),
    ('Tareq', 'tareq', '', 'Others', 'Alive', 'Taken through the mall’s fourth-floor glass by the infected Arzuna.', '', '', ''),
    ('The Ringmaster', 'the ringmaster', '', 'Others', 'Alive', 'The circus master in Orion’s origin.', '', '', ''),
    ('The Stalker', 'the stalker', 'Project Voren', 'Others', 'Alive', 'A former DEW experiment, a beast and demonic hybrid mutant who escaped. Born fragile and kind; Saya was his only connection.', '', '', ''),
    ('Niharo’s parents and sister', 'niharo''s parents and sister', '', 'Others', 'Alive', 'Old Order scientists who helped Freya hatch Arthur, and Niharo’s mute sister; killed by a mob in 1692.', '', '', ''),
    ('Agnus’s wife and daughter', 'agnus''s wife and daughter', '', 'Others', 'Alive', 'Kept alive as Asetra’s puppets; ended by Zayn in Season 2.', '', '', ''),
    ('Damian’s father', 'damian''s father', '', 'Others', 'Alive', 'Performed the ritual that turned Aldercrest abilities, and Damian’s own potential, into cards.', '', '', ''),
    ('Grace’s brother', 'grace''s brother', '', 'Others', 'Alive', 'Gave Grace the ring Derek brings back from the mall.', '', '', ''),
    ('Ethan’s father', 'ethan''s father', '', 'Others', 'Alive', 'A police officer (RAB) from Bangladesh who outranked Agnus.', '', '', ''),
    ('Ethan’s elder brother', 'ethan''s elder brother', '', 'Others', 'Alive', 'Tormented Ethan in childhood.', '', '', ''),
    ('Kaelor Ashvane', 'kaelor ashvane', 'The Oath-Warden', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Neurotoxic venom that paralyzes rather than destroys. He telegraphs every strike with a glowing hood-pulse around his arm: the warning means negotiation is over. The last ambassador to the Dragon Court.', 'The Oath-Warden', 'Neurotoxic venom that paralyzes rather than destroys. He telegraphs every strike with a glowing hood-pulse around his arm: the warning means negotiation is over. The last ambassador to the Dragon Court.', 'Divine Beasts'),
    ('Velmora Ishtaan', 'velmora ishtaan', 'The Veiled Regent', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Dual neurotoxic and cytotoxic venom, but she almost never fights. Her intelligence network, the Watching Eye, dismantles threats before they arrive. The Beast Realm’s de facto highest civil authority.', 'The Veiled Regent', 'Dual neurotoxic and cytotoxic venom, but she almost never fights. Her intelligence network, the Watching Eye, dismantles threats before they arrive. The Beast Realm’s de facto highest civil authority.', 'Divine Beasts'),
    ('Ophirion Drakhar', 'ophirion drakhar', 'The Hollow Crown', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. A towering apex snake-eater with a venom payload that could kill an elephant, who fights at full height. Offered the crown because the houses couldn’t safely oppose him.', 'The Hollow Crown', 'A towering apex snake-eater with a venom payload that could kill an elephant, who fights at full height. Offered the crown because the houses couldn’t safely oppose him.', 'Divine Beasts'),
    ('Sethan Vael', 'sethan vael', 'The Banded Judge', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Passive until he switches, then controlled neurotoxic sequences that disable motor functions in order. A Dragon Order-trained judge whose own law was exploited to destroy Hollowreed.', 'The Banded Judge', 'Passive until he switches, then controlled neurotoxic sequences that disable motor functions in order. A Dragon Order-trained judge whose own law was exploited to destroy Hollowreed.', 'Divine Beasts'),
    ('Viresh Kothar', 'viresh kothar', 'The Silent Bite', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Venom no one can predict a treatment for, and preparation so thorough the fight is the last step. The first to document the Viper Covenant, now working outside the system.', 'The Silent Bite', 'Venom no one can predict a treatment for, and preparation so thorough the fight is the last step. The first to document the Viper Covenant, now working outside the system.', 'Divine Beasts'),
    ('Sulhan Nightveil', 'sulhan nightveil', 'The Painless Death', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. A painless, progressively paralyzing venom. A former healer of the krait medical order who could make dying feel like release.', 'The Painless Death', 'A painless, progressively paralyzing venom. A former healer of the krait medical order who could make dying feel like release.', 'Divine Beasts'),
    ('Ravek Stillfang', 'ravek stillfang', 'The Patient Blade', 'Divine Beasts', 'Alive', 'Unconfirmed: developed in chat (31 Oct), not confirmed. Hemotoxic venom that turns the victim’s own blood against them, a figure-eight striking stance, and a viper’s heat sense that reads what every being desires.', 'The Patient Blade', 'Hemotoxic venom that turns the victim’s own blood against them, a figure-eight striking stance, and a viper’s heat sense that reads what every being desires.', 'Divine Beasts')
    ) AS v(nm, cand, title, rl, st, ds, old_title, old_ds, old_rl)
  LOOP
    target := NULL;
    db_canon := NULL;
    IF to_regclass('public.entity_name_aliases') IS NOT NULL THEN
      SELECT a.canonical_name INTO db_canon FROM public.entity_name_aliases a
       WHERE a.alias_norm = lower(regexp_replace(btrim(r.nm), '\s+', ' ', 'g'));
    END IF;

    SELECT e.id, e.name INTO target, target_name
      FROM public.entities e
     WHERE e.kind = 'character'
       AND lower(regexp_replace(btrim(e.name), '\s+', ' ', 'g')) IN (
             lower(regexp_replace(btrim(r.nm), '\s+', ' ', 'g')), r.cand, coalesce(db_canon, r.cand))
     ORDER BY (lower(regexp_replace(btrim(e.name), '\s+', ' ', 'g'))
               = lower(regexp_replace(btrim(r.nm), '\s+', ' ', 'g'))) DESC,
              (lower(regexp_replace(btrim(e.name), '\s+', ' ', 'g')) = r.cand) DESC
     LIMIT 1;

    IF target IS NULL THEN
      BEGIN
        INSERT INTO public.entities (kind, name, alias, role, status, description)
        VALUES ('character', r.nm, nullif(r.title, ''), nullif(r.rl, ''), r.st, r.ds);
      EXCEPTION WHEN others THEN
        RAISE NOTICE 'SCU lore update: skipped "%": %', r.nm, SQLERRM;
      END;
      CONTINUE;
    END IF;

    SELECT e.alias, e.description, e.role, coalesce(e.locked_fields, '{}')
      INTO cur_alias, cur_desc, cur_role, locked
      FROM public.entities e WHERE e.id = target;

    -- Text: replace the old chart text where it is still untouched, else add a note once.
    IF r.ds <> '' THEN
      IF r.old_ds <> '' AND btrim(coalesce(cur_desc, '')) = btrim(r.old_ds)
         AND NOT ('description' = ANY (locked)) THEN
        UPDATE public.entities SET description = r.ds WHERE id = target;
      ELSE
        n := 0;
        IF r.old_ds <> '' THEN
          UPDATE public.lore_notes SET text = r.ds
           WHERE entity_id = target AND source = 'SCU Cast chart' AND btrim(text) = btrim(r.old_ds)
             AND NOT EXISTS (SELECT 1 FROM public.lore_notes x
                              WHERE x.entity_id = target AND btrim(x.text) = btrim(r.ds));
          GET DIAGNOSTICS n = ROW_COUNT;
        END IF;
        IF n = 0
           AND NOT EXISTS (SELECT 1 FROM public.entities e
                            WHERE e.id = target AND btrim(e.description) = btrim(r.ds))
           AND NOT EXISTS (SELECT 1 FROM public.lore_notes x
                            WHERE x.entity_id = target AND btrim(x.text) = btrim(r.ds)) THEN
          INSERT INTO public.lore_notes (entity_id, text, source)
          VALUES (target, r.ds, 'SCU Cast chart');
        END IF;
      END IF;
    END IF;

    -- Group label (role) moves only while it still holds the chart's old label.
    IF r.old_rl <> '' AND r.rl <> r.old_rl AND cur_role = r.old_rl
       AND NOT ('role' = ANY (locked)) THEN
      UPDATE public.entities SET role = r.rl WHERE id = target;
    END IF;

    -- Titles: drop the superseded title, append the new title parts.
    IF NOT ('alias' = ANY (locked)) THEN
      IF r.old_title <> '' AND cur_alias IS NOT NULL
         AND NOT (lower(btrim(r.old_title)) = ANY (
               SELECT lower(btrim(x)) FROM unnest(string_to_array(r.title, ', ')) AS x)) THEN
        SELECT array_agg(p ORDER BY o) INTO parts
          FROM unnest(string_to_array(cur_alias, ' · ')) WITH ORDINALITY AS t(p, o)
         WHERE lower(btrim(p)) <> lower(btrim(r.old_title));
        cur_alias := nullif(array_to_string(coalesce(parts, '{}'), ' · '), '');
      END IF;
      FOREACH add_alias IN ARRAY (string_to_array(r.title, ', ') || ARRAY[r.nm]) LOOP
        CONTINUE WHEN add_alias IS NULL OR btrim(add_alias) = '';
        CONTINUE WHEN lower(btrim(add_alias)) = lower(btrim(target_name));
        CONTINUE WHEN cur_alias IS NOT NULL
          AND position(lower(btrim(add_alias)) IN lower(cur_alias)) > 0;
        cur_alias := CASE WHEN cur_alias IS NULL OR btrim(cur_alias) = ''
                          THEN btrim(add_alias) ELSE cur_alias || ' · ' || btrim(add_alias) END;
      END LOOP;
      UPDATE public.entities SET alias = cur_alias
       WHERE id = target AND alias IS DISTINCT FROM cur_alias;
    END IF;
  END LOOP;
END $$;

-- 3. Seed corrections on cards (0012): "Seraph" is Silas's title, Arashi dies in a Bloodline arc,
--    and these deaths are canon now.
UPDATE public.entities SET role = 'Blind Blade'
 WHERE kind = 'character' AND lower(btrim(name)) = 'kensho arashi'
   AND role = 'Seraph Patriarch & Nullborn Leader' AND NOT ('role' = ANY (coalesce(locked_fields, '{}')));
UPDATE public.entities
   SET description = 'Father of Yoshiko and Kazumi; a Nullborn leader who refused to kill the child Xinea and left the order. Killed from behind by Sloth in a Bloodline arc.'
 WHERE kind = 'character' AND lower(btrim(name)) = 'kensho arashi'
   AND description = 'Father of Yoshiko and Kazumi; Nullborn leader slain at the start of Season 5.'
   AND NOT ('description' = ANY (coalesce(locked_fields, '{}')));
UPDATE public.entities SET role = 'Daughter of Kensho Arashi'
 WHERE kind = 'character' AND lower(btrim(name)) = 'yoshiko arashi'
   AND role = 'Seraph of the Ash' AND NOT ('role' = ANY (coalesce(locked_fields, '{}')));
UPDATE public.entities SET status = 'Dead'
 WHERE kind = 'character'
   AND lower(btrim(name)) IN ('altan el-mansur', 'freya', 'marcello corvani', 'arthur', 'zaan')
   AND status = 'Alive' AND NOT ('status' = ANY (coalesce(locked_fields, '{}')));

-- 4. Rahim Ibn Suleiman is Raisa's husband, not Al-Ahd (0006 seeded "Rahim Al-Ahd" into Al-Ahd).
DELETE FROM public.entity_memberships m
 USING public.entities c, public.entities g
 WHERE m.character_id = c.id AND m.group_id = g.id
   AND lower(btrim(c.name)) IN ('rahim al-ahd', 'rahim ibn suleiman')
   AND lower(btrim(g.name)) = 'al-ahd';

-- 5. Series catalogue (0011): order is Sentinels S1-S5, Bloodline 1, Redline, Nur's arc,
--    Between Worlds 1, a Bloodline arc, Between Worlds 2; Divine Beast runs alongside.
DO $$
BEGIN
  IF to_regclass('public.series') IS NULL THEN RETURN; END IF;
  UPDATE public.series
     SET description = 'Black-ops combat following Marcello Corvani''s Redline team, led by Samuel Sterling and Ayaan Siddique.'
   WHERE id = '00000000-0000-4000-a000-000000000002'
     AND description = 'High-octane underground racing and black-ops combat following Marcello Corvani, Orion, and the Redline team across dimensions.';
  UPDATE public.series
     SET timeline_note = 'After the Sentinels era (after Season 5); Orion has been stranded in another realm since 2005.'
   WHERE id = '00000000-0000-4000-a000-000000000002'
     AND timeline_note = 'Prior to and concurrent with early Sentinels eras; dimension breach ~2005 to 2025.';
  UPDATE public.series
     SET timeline_note = 'Bloodline 1 follows Sentinels Season 2: HWKS, Niharo''s origin, Zaan and Khalid, Dorian, Eldrich and Norman, and Asetra''s betrayal, from 380 BC into the 20th century.'
   WHERE id = '00000000-0000-4000-a000-000000000003'
     AND timeline_note = 'Ancient origins, 380 BC to late medieval era (1417).';
  UPDATE public.series
     SET description = replace(description, 'Alister Quinn', 'Alistair Quinn'),
         season_names = array_replace(season_names, 'Alister', 'Alistair')
   WHERE id = '00000000-0000-4000-a000-000000000005'
     AND (description LIKE '%Alister Quinn%' OR 'Alister' = ANY (season_names));
  UPDATE public.series
     SET timeline_note = 'From the 15th century (Zaan, born 1428; his tragedy in 1454/55); individual standalone journeys.'
   WHERE id = '00000000-0000-4000-a000-000000000005'
     AND timeline_note = '15th century through 1904 Hayrabad; individual standalone journeys.';
  INSERT INTO public.series (id, title, description, season_count, season_names, genres, timeline_note)
  VALUES
    ('00000000-0000-4000-a000-000000000006', 'Between Worlds',
     'Isaac Ezekiel''s war. Between Worlds 1 shows Isaac at a basic level and ends with him turning antagonist in a time loop; in Between Worlds 2 he turns on the Sentinels, and Ethan''s return is shown live.',
     2, ARRAY['Between Worlds 1', 'Between Worlds 2'], ARRAY['Superhero', 'Dark Fantasy', 'Sci-Fi'],
     'After Redline and Nur''s demon-realm arc; a Bloodline arc sits between Between Worlds 1 and 2.'),
    ('00000000-0000-4000-a000-000000000007', 'Nur''s demon-realm arc',
     'The next-generation arc exploring the demon realm, with Nur as lead. Its final name is open; it is not "Sentinels 2", and there is no Sentinels 2 or 3.',
     0, ARRAY[]::text[], ARRAY['Dark Fantasy', 'Supernatural'],
     'After Redline, before Between Worlds.')
  ON CONFLICT (id) DO NOTHING;
END $$;

-- 6. Series rosters (0011/0012): Arthur dies to Rowan and Zaan with Shina in S4; "Seraph" is Silas's.
DO $$
BEGIN
  IF to_regclass('public.series_characters') IS NULL THEN RETURN; END IF;
  UPDATE public.series_characters sc SET status = 'Dead'
    FROM public.entities e
   WHERE sc.character_id = e.id AND lower(btrim(e.name)) IN ('arthur', 'zaan') AND sc.status = 'Alive';
  UPDATE public.series_characters SET role_in_series = 'Blind Blade'
   WHERE role_in_series = 'Seraph Patriarch & Nullborn Leader';
  UPDATE public.series_characters SET role_in_series = 'Daughter of Kensho Arashi'
   WHERE role_in_series IN ('Seraph of the Ash', 'Seraph of the Ash & Dragon Slayer')
     AND character_id IN (SELECT id FROM public.entities WHERE lower(btrim(name)) = 'yoshiko arashi');
  UPDATE public.series_characters SET role_in_series = replace(role_in_series, 'Alister', 'Alistair')
   WHERE role_in_series LIKE '%Alister%';
END $$;

-- 7. Codex card looks (app_settings codex_cards) follow the renamed cast cards.
UPDATE public.app_settings
   SET value = jsonb_set(value #- '{chars,Agnus El-Mansur}', '{chars,Altan El-Mansur}', value #> '{chars,Agnus El-Mansur}')
 WHERE key = 'codex_cards' AND value #> '{chars,Agnus El-Mansur}' IS NOT NULL
   AND value #> '{chars,Altan El-Mansur}' IS NULL;
UPDATE public.app_settings
   SET value = jsonb_set(value #- '{chars,Lucen Vale}', '{chars,Lucan Vale}', value #> '{chars,Lucen Vale}')
 WHERE key = 'codex_cards' AND value #> '{chars,Lucen Vale}' IS NOT NULL
   AND value #> '{chars,Lucan Vale}' IS NULL;
