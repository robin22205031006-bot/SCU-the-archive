# SCU lore update, 12–16 Dec 2026: change list (for Robin's approval)

Nothing in the app has been changed. This file only proposes changes. Apply nothing until Robin says "apply" (SCU_Claude_Instructions.pdf §3: "Propose changes … first; apply nothing until told").

## Counts

| Section | Items |
|---|---|
| A. New characters (and newly named characters) | 32 |
| B. Changes to existing characters | 90 (B1–B95; 5 are "no change" notes) |
| C. Story and timeline events (change / add) | 46 |
| D. Abilities and techniques | 30 |
| E. Deaths and status changes | 33 |
| F. Organizations, institutes and series catalogue | 16 |
| G. Dossier drafts | 35 entries (37 characters; G35 covers the three Mavericks) |
| H. Needs Robin's decision | 24 |
| **Total numbered proposals (A–F)** | **247** |

## How this list was built

**What is new.** `lore-dec2/` holds 55 PDFs. 31 of them are byte-for-byte the same files that were already applied in the 10–11 Dec update (migration 0017 and 0018): Aeric, Agnus, Alistair Quinn The Smiling Man, Asetra, Ayaan, Damian, Derek, Dorian, Eldrich, Elizah, Ethan, For Timelines and all, Freya, Grace, Isaac Ezekiel Between Worlds, Khalid, Corvani, Niharo, Nilanjona, Rowan, Full Profiles Part 2, Chronicle v1.8, Detailed Canon Report 10 Dec, Every Character, Samuel, Silas, Tedmond, Valeria, Xinea, Zaan, Zayn. The pasted Mateo episodes and Characters_2_updated chart are also word-for-word the copies used then. They are used here only for the dossiers in Section G and as background. The new material is:

| Key | Source | Date | Authority |
|---|---|---|---|
| CH12 | SCU_Chronicle_v1.12_Open_Questions_Answered.pdf | 16 Dec | Master record. Replaces v1.11 "in full" (p1). Wins over the Isaac and Khalid docs where they differ (p1). |
| KH16 | SCU_Khalid_Canon_Addendum_16_Dec_2026.pdf | 16 Dec | Detailed Khalid source; sits under CH12. |
| IS16 | SCU_Isaac_Canon_Update_16_Dec_2026.pdf | 16 Dec | Detailed Isaac source; replaces the 12 Dec update; sits under CH12. |
| EV16 | SCU_Evan_Grant_Canon_16_Dec_2026.pdf | 16 Dec | Robin's own words only. |
| PR16 | SCU_Character_Progression_and_Potential_16_Dec_2026.pdf (13 and 14 Dec versions differ only in the lines quoted below) | 16 Dec | Scores are Claude's analysis, not canon (LOG13 p4). Only the names table (p7) and the Robin-attributed lines are used. |
| LOG13 | SCU_Canon_Change_Log_13_Dec_2026.pdf | 13 Dec | Robin's changes 11–13 Dec. |
| CH11, CH10 | Chronicle v1.11 (names pass, 14 Dec) and v1.10 (14 Dec) | 14 Dec | Superseded by CH12; CH11 used only for the names table that CH12 does not reprint. |
| DLG14 | SCU_Dialogue_Book_14_Dec_2026.pdf | 14 Dec | Quote collection. Tags [R] Robin, [D] project doc, [C] older chat. |
| COR12 | SCU_Corrections_Character_Stories_and_Alistair.pdf | 12 Dec | Corrections to old story PDFs. |
| ISD12 | Isaac_Ezekiel_Character_Dossier.pdf | 12 Dec | Superseded by IS16/CH12 where they differ. |
| ISU12 | Isaac_Canon_Update_Between_Worlds.pdf | 12 Dec | Superseded by IS16. |
| DATE | The_First_Date_Weston_and_Hana.pdf (writer's notes list Robin's 12 Dec beats; everything tagged PROPOSED is Claude's) | 12 Dec | Story file. |
| NOISE | The_Noise_Before_the_Silence_Elizah_and_Nyxia.pdf | undated | Story file (the Nyxia, Elizah and Samuel episode). |
| CRACK | The_First_Crack_Grace_and_Derek.pdf | undated | Story file, S3. |
| SILK | Concrete_and_Silk_Samuel_and_Arzuna.pdf | undated | Story file, S4. Its own notes say it was not cross-checked against canon. |
| ISSA | Issabela_Shadows_of_Honor.pdf | undated | Side story, with a "canon notes" page. |
| AAR | Aariz Maddox Origin Story (pasted, 12 episodes) | undated | Story file. |
| MAV | Legacy_of_maverick.pdf | undated | AI write-up of Robin's notes. |
| INST | All_the_institute_of_SCU.pdf | undated | AI "org breakdown". CH12 p1 ranks org breakdowns lowest. Used only where nothing newer speaks. |
| AQ | ALISTAIR_QUINN.pdf | undated | AI write-up; COR12 Part A retires its "every detail confirmed" line. |
| WT | Westons_Things.pdf | undated | AI chat. Not used for canon. |
| INSTR | SCU_Claude_Instructions.pdf | 17 Dec | Author's instructions. Followed. |
| F:Name | The 11 Dec per-character Complete Story Files | 11 Dec | Already applied; used in G and where nothing newer speaks. |

**Precedence used** (your ruling, and CH12 p1's own authority order): Robin's latest word > 16 Dec > 15 Dec > 14 Dec > 13 Dec > 12 Dec > 11 Dec > 10 Dec; CH12 > CH11 > CH10 > v1.8; dedicated updates (KH16, IS16, EV16, COR12, LOG13) beat general docs of the same or an earlier date, but CH12 wins over KH16 and IS16 where they differ (both say so). Characters_2_updated and its death chart are superseded; **no item below depends on them** (where CH12 itself cites "death chart" for Jada, Joe and Niharo Prime, CH12 is the authority).

**Robin's standing rulings kept:** Tedmond is not summoned in BW2; Rowan's earth is his own work; Zaan is on no team in S3; Xinea (as Nyxia) rescues Grace and Tedmond; canon spellings (Norman "The Paleborne", Altan "Agnus" El-Mansur, Lucan Vale, the Nezha). CH12 p11 and COR12 Part C list Tedmond among Damian's summons, which contradicts the first ruling; that is flagged in H1 and not applied.

**Tags.** [C] the app value contradicts the newer source. [N] new fact the app does not have. [S] status or death. Every item names the app field and the source page or section.

**Where the fields live** (same as the 11 Dec list): cast rows in `src/lib/scu-cast.ts` ROWS and `codex/codex.base.html` CAST (line 530), regenerated into `src/generated/codex-canon.json`; timeline `TL.EV[n]` on line 1182 of `codex/codex.base.html` (index = `codex-canon.json` `events[n]`, 0-based); deaths `DEATH_EVENT`/`RETURN_EVENT`/`ALLOW` (lines 1537–1539); orgs `ORGS0` (line 2029); series `SER0` (line 1782) and `src/lib/series.ts`; DB through a new migration 0019.

---

## A. New characters, and characters who now have names

Group keys are the cast groups in `scu-cast.ts`. "First appearance" is where the source first shows them.

### A1–A17. Existing unnamed cards that now have canon names

These cards already exist. The proposal is to give them their names (rename vs alias is H16).

| # | Existing card | Canon name | Title/codename | Bloodline | Group | Status | Source |
|---|---|---|---|---|---|---|---|
| A1 | Arashi's wife | **Amane** ("heavenly sound"; Robin picked it) | — | Married into Kara, Kurohana clan | kara | Dead (granted death by her daughters, Bloodline 2) | PR16 p7; CH11 p1; CH12 p7, p10 |
| A2 | Pride | **Takamori** (male) | Pride, Sin of Pride | Kara, Kurohana clan | kara | Dead (killed by his son Mashiho, Bloodline 2) | PR16 p7; CH12 p7, p10 |
| A3 | Lust | **Shigure** (male, "autumn drizzle") | Lust, Sin of Lust | Kara, Kurohana clan | kara | see H12 | PR16 p7; CH12 p7 |
| A4 | Greed | **Kanemori** (male, "gold keeper") | Greed, Sin of Greed | Kara, Kurohana clan | kara | see H12 | PR16 p7; CH12 p7 |
| A5 | Sloth | **Zenji** (male, "stillness") | Sloth, Sin of Sloth | Kara, Kurohana clan | kara | Dead (killed by Yoshiko and Kazumi, Bloodline 2) | PR16 p7; CH12 p9, p10 |
| A6 | Envy | **Kuzuha** (FEMALE, "kudzu leaf") | Envy, Sin of Envy | Kara, Kurohana clan | kara | see H12 | PR16 p7; CH11 p1 |
| A7 | Gluttony | **Ine** (FEMALE, "rice plant") | Gluttony, Sin of Gluttony | Kara, Kurohana clan | kara | see H12 | PR16 p7; CH11 p1 |
| A8 | The Judgement bearer | **Balam** (Maya for jaguar) | First bearer of Athena's Judgement | None recorded | legends | Dead (killed ~380 BC) | PR16 p6–7; CH12 p5 |
| A9 | Agnus's wife and daughter (one card) | **Wajda** (wife) | — | Married into El-Mansur | others | Dead (ended by Zayn, S2) | PR16 p5, p7; CH12 p8 |
| A10 | (same card) | **Tayma** (daughter) | — | El-Mansur | others | Dead (ended by Zayn, S2) | PR16 p5, p7; CH12 p8 |
| A11 | Corvani's wife | **Nerina** | — | None | redline | Alive; guarded by Redline and Valeria after Corvani's death | PR16 p7; CH12 p10 |
| A12 | Corvani's son | **Tito** | — | None | redline | Alive; primary-school age at Corvani's death | PR16 p7; CH12 p10 |
| A13 | Niharo's parents and sister (one card) | **Edric** (father; era-neutral name) | — | None | others | Dead (1692) | PR16 p6–7; CH12 p6 |
| A14 | (same card) | **Liora** (mother) | — | None | others | Dead (1692) | PR16 p7; CH12 p6 |
| A15 | (same card) | **Wren** (sister; non-verbal, held the monkey-king teddy) | — | None | others | Dead (1692) | PR16 p7; CH12 p6 |
| A16 | Maverick #3 | **Idris** (Arabic: the interpreter); "name never revealed in canon so far" | Maverick #3 | None | redline | Alive | PR16 p4, p7; CH12 p7 |
| A17 | Adrian Kessler | name already in the app; now confirmed "NOT Russian (Robin, 14 Dec)"; "name never revealed in canon so far" | Maverick #2 | None | others | Alive (vanished) | PR16 p4, p7; CH12 p7 |

A9/A10 and A13–A15 split one combined card into named people. The combined cards would stay as merge targets (H16).

### A18–A32. New characters

| # | Name | Real/outside name | Title/codename | Bloodline | Group | First appearance | Status | Source |
|---|---|---|---|---|---|---|---|---|
| A18 | **Ansel** | — | — | None | others | 2005 (his death); "Only Stitch should ever say it." | Dead, 2005 | PR16 p7; CH12 p4, p7 |
| A19 | **Elara Maddox** | — | — | From the beast realm: "could take the shape of any beast in this world … a gift that has come to this realm perhaps four times in all its history, and she was the strongest of the four" | beasts | AAR Ep 1 | Dead (killed by the old man, A23; found by rangers) | AAR Ep 1, 9, 11 |
| A20 | **Julian Maddox** | — | — | Human | others | AAR Ep 1 | Alive | AAR Ep 1, 5, 10, 12 |
| A21 | **Ayo** (surname not stated) | — | — | Human; Julian's son by another mother, Aariz's half-brother ("Baba says that's my brother") | others | AAR Ep 10 | Alive | AAR Ep 10, 12 |
| A22 | **The wolf** (unnamed) | — | — | Beast | beasts | AAR Ep 6 | Alive | AAR Ep 6–8, 12 |
| A23 | **The old man** (unnamed; white braid, patched robe, heals) | — | — | Beast realm | beasts | AAR Ep 11 | Dead (killed by Aariz) | AAR Ep 11–12. Identity: H5 |
| A24 | **Colonel Biscuit** | — | — | Aariz's dog | others | AAR Ep 3 | Alive (old) | AAR Ep 3, 5, 9 |
| A25 | **Tunde Bello** | — | — | Human | others | AAR Ep 1 | Alive | AAR Ep 1–2 |
| A26 | **Amara Eze** | — | — | Human | others | AAR Ep 1 | Alive | AAR Ep 1 |
| A27 | **Leo Mensah** | — | — | Human | others | AAR Ep 3 | Alive | AAR Ep 3 |
| A28 | **Big Joseph** (15) and **Kwabena** (14), school bullies | — | — | Human | others | AAR Ep 2, Ep 3 | Alive | AAR Ep 2–3 |
| A29 | **Asim** | — | — | Human | legends | Istanbul, 1461 (shelters Issabela, takes her to the Cave of Rituals); F:Khalid: Khalid beats "Asim's 17-year-old son" (~1455) | Unknown | ISSA Part II p11; F:Khalid timeline |
| A30 | **Malice** | — | — | Demon | villains | Named once: one of those who "still thought [Iqaris] might reincarnate" | Unknown | CH12 p5 |
| A31 | **Elith** | — | — | Demon | villains | Same line | Unknown | CH12 p5 |
| A32 | **Mr Haldane** (teacher) | — | — | Human | others | AAR Ep 3 | Alive | AAR Ep 3 |

Not added as characters: **Hana** is Yoshiko's café cover name, not a person (B-Yoshiko). "Yoshida" is Claude's proposal (DATE notes, "PROPOSED") and is not canon. **Ramij** is the app's existing alias for Ramiz Al-Ahd (`adminLoreSync` `ramij: "ramiz al-ahd"`); KH16 and CH12 p5 spell it Ramij. A24–A28 and A32 are minor; add them only if you want the Aariz cast complete.

---

## B. Changes to existing characters

Format: **field**: old → new. Source. Why it wins. "Desc" means the cast abilities/desc text (`scu-cast.ts` col 5, Codex CAST desc).

### Ethan Thorne
B1. [N] Desc: add "His first university admission failed; it took about three years, then he was admitted to a private university, before the Sentinels formed. The vow story that shapes his calm is set there." CH12 p2 row 2, p7, p13 row 63 (Robin 13 Dec). Replaces F:Ethan "Before S1: Fails university entry" (11 Dec, older).
B2. [N] Desc: add "Alive but declared dead to the whole world from Season 1: Stitch announced his death and kept him in an experimental chamber." CH12 p8 (Robin 15 Dec).
B3. [N] Desc: add "Before the Sentinels he ran a shelter for kids who did not fit, where he taught Aariz and Nur; he sent Aariz away to protect him." AAR Ep 7–8; CH12 p10 (Robin 15 Dec: "disbanded him from his shelter").
B4. [N] Desc: add "In the S3 Aariz fight Elizah is in his own body but the consciousness is Ethan's, so both are Ethan; the philosophical clash triggers Ethan's consciousness. He loses to Aariz on purpose to give him a goal." CH12 p1 row K, p9, p10 (Robin 15–16 Dec). See H4 for what this retires.
B5. [N] Relationships: Weston counts Ethan "one of my closest friends"; Ethan and Xinea sent Weston the invitation letter. CH12 p7; DATE (Robin beats).

### Elizah
B6. [C] Nickname for Xinea: app (F:Elizah, DLG14) "Darkling" → CH12 p1 row M: "'Darling', said to Nyxia in her dark mode (full ability unlocked)". Spelling decision: H6.
B7. [N] Desc: "Nyxia's feelings for him are kept ambiguous on purpose." CH12 p1 row N (16 Dec).
B8. [N] The flower, burger and "hotel without el" lines are Robin's. CH12 p1 row O.

### Zayn Hayes
B9. No change needed. (PR16 p2 restates canon.)

### Xinea (Nyxia)
B10. [N] Desc: "Evan Grant was her only partner before Ethan; she ended it when he pulled away for a reason still secret. She and Samuel had a spark before the Sentinels, never a proper relationship." EV16 §"The relationship with Xinea".
B11. [N] Desc: "She has a dark mode, with her full ability unlocked." CH12 p1 row M, p8.
B12. [N] Desc: Yoshiko returns in S1 as her lawyer, then manager. CH12 p7 (already partly in F:Xinea; add the manager step).

### Valeria
B13. [N] Desc: "Against Mateo she could have used Kara Yazgı and did not, because she can see he is not truly a villain." CH12 p1 row AG, p9, p14 row 105 (16 Dec).

### Nilanjona
B14. No change. (PR16 p2: "helps end Niharo Prime" matches.)

### Grace
B15. [N] Desc: "A medical student who wanted to save lives." F:Grace dossier; PR16 p2. (App lacks it.)
B16. [N] Desc: in S3 her bond with the chip-free Derek begins ("You scared me more when you didn't feel anything"). CRACK ch. 4.

### Weston Hale
B17. [N] Desc: "Just before the Sentinels form (already announced and public), Weston goes on a café date with a girl called Hana: Yoshiko in disguise, a spy who began it to stay close to the team and Xinea. He tells her what he is despite resolving to hide it, and does not know why abilities come to certain people. Ethan is one of his closest friends; Ethan and Xinea had already sent him an invitation letter he had not accepted." CH12 p7 (Robin 12 and 16 Dec); DATE (Robin beats).
B18. [N] Desc: "He only dates normal humans, for a strong emotional reason kept secret for the story." CH12 p1 row AA, p7.
B19. [N] Desc: "In Season 4, when Yoshiko is revealed, he denies it, then slowly accepts and fights his fear." CH12 p1 row AB, p9; PR16 p2.
B20. [N] Personality: "His date personality has some Barry Allen-style traits." LOG13 p3; CH12 p7.

### Damian Brown
B21. [N] Desc: "He helps Isaac escape the BW1 time loop." CH12 p1 row W, p11 (16 Dec).

### Rowan Colloway
B22. No change. (CH12 p9 and LOG13 p3 confirm "Rowan ended Arthur alone", already in the app.)

### Ayaan Siddique
B23. [N] Desc: "After Stitch, most of his tech came from Victor's authority, even after Victor's death; in Redline, Evan Grant's money buys the materials." EV16 §"The money".

### Samuel Sterling
B24. [N] Desc: "Inside DEW until Ethan's 'death' in S1." EV16 §"Checks carried".
B25. [N] Desc: "In S4 he meets Arzuna at a burning army camp while hunting a refined demon-blood DEW experiment; Saya brings Valeria's letter that Aariz is near the Beast Realm." CH12 p9; SILK ch. 3. (Placement confirmed by CH12; the scene text is SILK.)

### Derek Miles
B26. [C] Real name (`realName` "Rifat") → empty. "'Rifat' is an old draft name for Derek Miles … Use only Derek Miles" (LOG13 p3; CH12 p3, p13 row 75). Keep `rifat` as a merge alias. H17.

### David (Dawood)
B27. No change.

### Arzuna
B28. [N] Desc: "In S4 she refuses demon blood and no longer drinks from people; she meets Samuel while hunting DEW experiments." CH12 p9; SILK ch. 1–3.
B29. [N, pending H11] Desc: "Aariz's blood, from an earlier bite in the deep forest, gives her beast instincts and alertness, not full beast-morphing." SILK ch. 1, 3. SILK's own notes say this was not checked.

### Nur
B30. [C] Desc: "He leads the next-generation demon-realm arc before Between Worlds (its name is open; it is not 'Sentinels 2')" → "…before Between Worlds: **To the Darkness**." CH12 p1 row P, p4, p13 row 54; PR16 p4.
B31. [N] Desc: "As a boy he lived at Ethan's shelter, where he met Aariz." AAR Ep 8.
B32. [N] Desc: "Evan Grant sponsors his next-generation team." EV16 table.
B33. [N] Desc (Iqaris link): "In 2003 Mephisto put Iqaris's stored death-soul essence into him. It failed: Nur is Nur, with a similar persona and a similar but not identical ability level." IS16 §4; CH12 p5. App says "Carries Iqaris's soul essence"; keep and add "it failed".

### Aariz Maddox
B34. [N] Desc: family and origin: "Son of Julian Maddox, an abusive father, and Elara, a beast-realm shapeshifter. The 'loud boy' at school because of the silence at home. At 13 his beast nature wakes (Predator Sense, claws); Ethan takes him into his shelter, then sends him away." AAR Ep 1–8.
B35. [N] Desc: CH12 p10 (Robin 15 Dec): "Ethan disbanded him to protect him, because the beast instinct inside him could make him kill himself if he did not learn to live with it. Aariz felt abandoned and wanted to prove 'wrong is wrong, no need for kindness'. He was always anti-hero."
B36. [N] Desc: "In S3 he fights Elizah, believing he is a changed Ethan; he never knew about the alter ego. He then vanishes to learn what he is, ends up in Divine Beast, where he ends Azwain's father, and returns knowing Ethan is dead; the grief makes him heroic. He meets Ethan again only in Between Worlds. He joins Nur's team later." CH12 p10, p11; PR16 p4.
B37. [N] Desc: "His mother leaves him her necklace (a green-black stone with a spiral); it leads him across the river into the beast realm." AAR Ep 10.

### Agnus (Altan El-Mansur)
B38. [C] Desc: "Born in the 1970s (est.)" → "He lived about 500 years and had children late, because he fell in love late." CH12 p2 row 10, p3, p6 (Robin 13 Dec). Older: F:Agnus dossier "Born 1970s (est.)" (11 Dec).
B39. [C] Desc: "One of the second-demon-war four (about 1990–2004)" → "(20th century)". CH12 p4, p6, p13 row 53. 2000–2004 is not the 20th century; the ~1990–2004 estimate (11 Dec files) is not in CH12.
B40. [N] Label: "a tragic antagonist" (Robin 14 Dec). CH12 p2 row D, p14 row 81; PR16 p5. Group unchanged.
B41. [N] Family names: wife Wajda, daughter Tayma (A9–A10).

### Tedmond Duskmoor
B42. [N] Desc: "After the first demon war and Soa's death he offers Dorian and Norman (not Eldrich) a dragon hunt; his real aim is to recruit them against Isaac. They refuse. Warned by the Nezha, he goes after Isaac himself, and Isaac sends him into the void by instinct." CH12 p2 row 5, p6, p14 row 104 (Robin 13 and 16 Dec). Older F:Tedmond "vanishes willingly" is superseded.
B43. No change to the ruling: "Damian's summoning … fails on him, because he isn't dead" stays (H1).

### Silas Duskmoor
B44. [C] Desc: "half of the second-demon-war duo" stays; any "1990–2004" date → "20th century" (as B39). F:Silas dossier.

### Eldrich Aldercrest
B45. [N] Desc: "Not part of Tedmond's dragon-hunt offer." CH12 p1 row AF (16 Dec).
B46. [C] Desc: second demon war date "~1990–2004" → "20th century" (as B39).

### Dorian Cross
B47. [C] Real name ("John") → empty; "Dorian's and Eldrich's old draft names are John and Liam (retired)". CH12 p3, p13 row 50. Keep as aliases. H17.
B48. [C] Eldrich real name ("Liam") → empty. Same source. H17.

### Zaan al-Murad
B49. [N] Desc: "In 1455 young Khalid (14) meets him by the river before the burial, when Zaan is at his most haunted; Zaan then has Hisam bury him." KH16 p1 §"The order inside 1455"; CH12 p2 row AI, p5. See H7 for the Hidden Ones.
B50. [N] Desc: "He never knew Shina survived in her grave; he learns after Khalid's unsealing (1461)." KH16 p1; CH12 p2 row 7.

### Shina Nasrin
B51. [N] Desc: "Her soul came back weak, through flaws in the ritual. She lived on, conscious, in her grave, too weak to come out; Zaan never knew. After Khalid broke Asetra's seal (1461), Asetra took her body as a vessel and slowly erased her consciousness; it returned slowly after Asetra's defeat in S3." CH12 p2 row 7, p5, p9 (Robin 13 Dec); KH16 p1.

### Khalid
B52. [N] Desc: "Calculating, not broken: tragedies happened to him, but he never counted them as tragedies. He saw bonds as weakness; he wanted only power, the key and access. He did love Issabela, but it never outranked the key." KH16 p1 (Robin 14 Dec).
B53. [N] Desc: "The Maphistoe pact at 14 had one condition: free the sealed soul (Asetra) and get his full ability. The Rome years were set-up for it; the cathedral night in 1461, when he is 20, is the unsealing." KH16 p1; CH12 p2 row AE, p5–6 (16 Dec).
B54. [N] Desc: "He never knew about Kara Yazgı, or that Anna called for it." KH16 p1.
B55. [N] Desc: "In his standalone story he feels like a good guy until the very last moment, when he is revealed as a manipulator (the staged-grief reveal)." LOG13 p3; CH12 p3 row 19, p9.

### Francisco (Nasab ibn Khalil)
B56. [N] Desc: "A Christian spy who took the name Nasab to join the Ottoman army. He learned a wrong ritual, turned greedy, tried to summon a demon in the cave, and showed Khalid the cave; later he tried to stop Khalid going back. Khalid raised the cave and the ritual in front of officers so Nasab would be arrested; Hidden Ones assassins, blended in as Ottomans, heard it and killed Nasab at home (1455). He secretly gave Khalid the name Kelvan. Ayesha never knew he was not Muslim." KH16 p1. App's "beheaded by the Hidden Ones" stays compatible (F:Khalid: "beheaded by masked killers"). "Working alongside Rahim": H8.

### Ayesha (Khalid's mother)
B57. [C] Desc: framed for Nasab's murder "by the Ottoman commander. That was not Khalid's doing." KH16 p1. App TL#20 says only "Ayesha is framed".

### Anna (Anna la Sarta)
B58. [C] Desc: "Killed by Khalid around 1460" → "in 1461, on the cathedral night". CH12 p4, p5–6; KH16 p1.

### Issabela
B59. [N] Desc: "Muslim; true name Zaynab, used only 'in the shadows, for the mission, for survival'; the same age as Khalid; fights with daggers, a sword, and a chain. After Rome her creed was 'Attachments make you weak. I lost everything because I felt.' Demoted after the Khalid tragedy, she became a cold assassin; she spared her father's old mentor, then Piedro, then refused Anthony's demand to kill him." ISSA Part I p4, Part III.

### Rahim Ibn Suleiman
B60. [C] Desc: "Raisa's husband." → "Raisa's betrothed in Zaan's story; the wedding never finished, because Zaan took her away (1454/55). One of Isaac Ezekiel's many lives: as Rahim he learned Raisa's research. He lives on until the twist, an intentional mystery. Surname Ibn Suleiman (kept, 16 Dec)." LOG13 p2; COR12 Part B; IS16 §1–2; CH12 p1 row R, p2 rows 13, p5.

### Isaac Ezekiel
B61. [C] Desc: "Genius intellect, technology and magic learned through sleep time jumps." → "Genius intellect: witch magic and Aldercrest magic (their source is a secret for later), his own technology beyond ECAP's and DEW's, Alt David's Earth tech, the complete ECAP and DEW records, and Raisa's time-based research, learned as Rahim." COR12 Part C; ISD12 §3; IS16 §1. "Learned through sleep time jumps" is not in any newer source.
B62. [N] Desc: "His original life is the witch-raised one. Revived with Raisa's research, he begins to jump (the first jump comes from the revival; the ability came 'from his side', a secret). He jumps across timelines and realms, forward and backward, after each heavy loss, in sleep; each time he forgets and chooses love and goodness. Named lives: the HWKS life and Rahim. He was Iqaris's friend in one life and present at his betrayal." IS16 §1; CH12 p1 rows S–T, p2 row 3, p5, p10.
B63. [N] Desc: "Forced into villainy, he concludes every living thing and system is rotten under insecurity, feels like the chosen one, and chooses to wipe everything and start from scratch: the arrogance starts there. The mask follows the time loop." IS16 §1; CH12 p10–11.
B64. [N] Desc: "BW1: memories return at its end; the last scene of the loop reveals Rahim; he escapes the loop with Damian's help. BW2: he swaps consciousness with past-life variants (reason and cost still being written)." IS16 §1; CH12 p1 rows U, W, p11.
B65. [N] Desc: "Domain Thessavar, a mythical city far from humankind, on a different frequency; organisation The Unwritten." ISD12 §1; CH12 p5. ("Aethmos is its ivy-covered ruin": H9.)

### Isaac's father / Isaac's mother
B66. [N] Isaac's father desc: "A good family man who fell for a witch and weakened the human realm's seal, then other seals out of greed. Killed by Tedmond." COR12 Part C; IS16 §1.
B67. [N] Isaac's mother desc: add "She taught him to be good and not vengeful." ISD12 §4.2; COR12 Part C ("taught him to be good"). Keep the existing "Sold her soul to Mephisto to preserve his body." Their names are a secret (ISD12 §4.2).

### Iqaris
B68. [N] Desc: "An ancient top demon who mastered witch arts, a legend among demons. He lost his low-class father at the humans' betrayal of demons at the Mayan civilization, fought young in the Asetra war, and became a great demon hero. After the Asetra war he died of the shock of being betrayed by his own species, at the Mayan civilization. He never performed a rebirth ritual. Isaac was his friend in one life." IS16 §4; CH12 p5.

### Marcello Corvani
B69. [C] Desc: "Born about 1970 (est.)" → "Born about 1979, the same age as Arashi; 25 years younger than Stitch and Victor." CH12 p2 row 9, p4, p13 row 69 (Robin 13 Dec). F:Corvani "~1970" is older.
B70. [C] Desc: "He loses an eye to Alt David in the pocket dimension in 2005" → "He enters the pocket dimension in 2005; during Season 1, still inside it, Alt David takes his eye, so he comes out one-eyed at the S1 finale." CH12 p2 row 8, p4, p7, p8, p13 row 68 (Robin 13 Dec, corrected 14 Dec).
B71. [N] Desc: "His team has no name. It formed unplanned, from people acting solo against hybrids who later worked as a team, until Arvin brought the news of the seven families." CH12 p1 row X, p10 (16 Dec); EV16 §Checks. Family: wife Nerina, son Tito (A11–A12).

### Alt David (`realName`/key "alter david")
B72. [C] Desc: "He took Corvani's eye in 2005" → "He took Corvani's eye inside the pocket dimension during Season 1." Same sources as B70.
B73. [C] Desc: "…using … the Aether siphon stone" stays, add: "He does not leave with the aether stone in S1; he gets it later, from Aeric, who held the unlocked Aether siphon (the stone cannot be used without activating it)." CH12 p1 row AD, p3, p8 (16 Dec); PR16 p6.
B74. [N] Desc: "His face is shown when he arrives in S1 (two men with one face); his identity as the Covenant leader is revealed in S4 (the 'S5' version is retired)." LOG13 p3; CH12 p3 row 18. Also "The alt Cube goes to David first, but David was a double agent with Alt Ethan, who caught his play and took it." CH12 p8.

### Aeric Valenheart
B75. [C] Desc: "Alt David assassinates him at the end of Season 4" → "He is assassinated at the end of Season 4. He held the unlocked Aether siphon and is the one who gave the stone to Alt David (scene order not stated)." CH12 p1 row AD, p3, p9; PR16 p3. Assassin's identity: H10.
B76. [N] Desc: "His first pocket-dimension stay begins in 1354 AD (confirmed 16 Dec); the second begins after the 20th-century war team disbands." CH12 p1 row H, p4, p5; PR16 p3. (App already has 1354; this confirms it and fixes the second stay's timing.)

### Kensho Arashi
B77. [C] Desc: "Killed from behind by Sloth in a Bloodline arc." → "In Season 5, at the present, having killed four of his siblings, he is stopped by Alt David and killed from behind by Sloth (Zenji) while Kazumi watches. His prime is shown in Bloodline 2." CH12 p2 row 6, p9, p13 row 31 (Robin 13 Dec). Wife Amane (A1).
B78. [N] Desc: "Corvani, hunting the Nullborn and not knowing Arashi had left it, came for the members living with him, so Arashi had to leave; Yoshiko stayed guarding Xinea and Corvani raised her without knowing she was Arashi's daughter." CH12 p7.

### Yoshiko Arashi
B79. [N] Desc: "Her café cover name is Hana (Robin 16 Dec). She vanished when Weston would not join the Sentinels, then fell for him for real, and returned in S1 as Xinea's lawyer in disguise (meeting Weston face to face without him recognising her), then as manager. The audience connects her in S4." CH12 p1 row AC, p7; LOG13 p3; DATE notes.
B80. [N] Desc: "Twin of Kazumi; mother Amane." CH12 p7, p10.

### Kazumi, Mashiho, Kaizen, Isagi
B81. [N] Kazumi desc: "Raised by Greed (Kanemori) on lies; learns she is a twin (shown in S5 and Bloodline 2); with Yoshiko and Mashiho slaughters the Kurohana; first rebuilds the Kara clan with Mashiho." CH12 p7, p10; PR16 p3.
B82. [C] Mashiho, Kaizen, Isagi bloodline "son of Pride" → "son of Pride (Takamori)". PR16 p3–4, p7.

### Arashi's wife (Amane)
B83. [C] Desc: "Assaulted by Lust and threatened into silence by the brothers" → "Raped by Lust (Shigure); she shielded him under threat to their unborn twins." CH12 p7. "Brothers" → "siblings": two of the seven are female (PR16 p7).

### Stitch, William Victor
B84. [C] Birth (TL#50 and any desc): "around 1945 (est.)" → "~1954". CH12 p4 ("~1954 Stitch and Victor born; Corvani is 25 years younger").
B85. [N] Victor desc: "His son Ansel died in 2005." PR16 p7; CH12 p7.
B86. [N] Stitch desc: "ECAP's public chairperson; Victor held the real authority after 2005." EV16 §"The money"; CH12 p7.

### Sean Stone (Maverick #1), Adrian Kessler (Maverick #2), Maverick #3 (Idris)
B87. [N] Sean desc: "British, 43 when he founds HWKS in the mid-1970s (confirmed 16 Dec)." CH12 p1 row Z, p4, p7.
B88. [N] Kessler desc: add "The world guessed he was a Russian operative; he is not Russian." CH12 p7; PR16 p7.
B89. [N] Idris desc: add the name (A16).

### Evan Grant
B90. [C] Desc: "A Redline core team member." → "An ordinary human with no abilities. Xinea's ex-boyfriend and her only partner before Ethan; he suddenly kept his distance although he loved her (the reason is a secret), and she ended it. First seen in Sentinels S2 during a city fight, then mostly as Xinea's good friend. In Redline he returns as a millionaire businessman and sponsors the whole team, and later Nur's team." EV16 (all sections). Real name "Mubasshir" stays as the outside name.

### Mateo Cruz
B91. [N] Desc: "His 'mother painting' is the wall painting his father used to see. He is 19 in Eps 12–14. Not truly a villain, which is why Valeria never turns Kara Yazgı on him." CH12 p1 rows AG–AH, p10.

### Arvin
B92. [N] Desc: "A former paracommando who worked in the NSI. He brought Corvani's team the news of the seven families. His coaching boy dies at the real peak of the violence, 19–21 July." CH12 p1 row X, p10, p11; LOG13 p3.

### Asetra, Balam
B93. [N] Asetra desc: "She loved Balam, the first Judgement bearer, and carried his child; humans used divine law against her; Balam sealed her and was killed, and the unborn child was killed." CH12 p5; PR16 p6.
B94. [N] Balam desc (A8): as B93, and "In BW2 Grace sees him in the void." (existing app text kept).

### Soa Aldercrest
B95. [N] Desc: "Eldrich's cousin, with double golden eyes and Athena's Judgement; pressured by the clan, she took her own life after the first demon war. Her hide-and-seek idea ('near, not far') became the throne hiding place." CH12 p6.

Count check: B items are numbered B1–B95; B9, B14, B22, B27 and B43 are "no change" notes, so the table at the top counts **90** changes.

---

## C. Story and timeline events

`TL#n` = `codex-canon.json` `events[n]` (Codex `TL.EV[n]`). "when" is the event's date field.

### C1–C27. Changes to existing events

C1. [C] TL#11 "Tedmond conquers Thessavar" (when "Before 1428"): keep the date (ISU12 §03: the original life predates Zaan); text "Later he kills Isaac too, by raw skill" → add "Isaac is killed once (not twice)". ISD12 §8.
C2. [N] TL#12 "A mother's contract": add "She taught him to be good, not vengeful; witches raised and taught him after her death." ISD12 §4.2.
C3. [C] TL#20 "Khalid meets Zaan by the river" (1455): text → "Zaan's tragedy comes first. Khalid, fourteen, meets Zaan by the river before the burial, when Zaan is at his most haunted. Zaan has Hisam bury him. Then Nasab dies and Khalid makes the Maphistoe pact; Hidden Ones assassins are active; Khalid leaves for Italy by boat with Ramij." KH16 p1; CH12 p2 row AI, p5.
C4. [C] TL#20: "Ayesha is framed" → "the Ottoman commander frames Ayesha (not Khalid's doing)". KH16 p1.
C5. [C] TL#21 "The Hidden Ones are born" (when "1455–1470"): KH16 p2: "The earlier note that the Hidden Ones network was founded around 1455 to 1470 after Zaan's story is superseded: Hidden Ones assassins already exist around 1455." New text and date: H7.
C6. [C] TL#23 "Kelvan unmasked" (1461): add "This cathedral night is the unsealing: Khalid is 20; the soul takes Shina's body and slowly erases her." KH16 p1; CH12 p2 row AE, p5.
C7. [C] TL#32 "The first demon war" (1508–1512): remove "He invites Dorian and Norman to hunt dragons; both refuse." and put it in a new event after Soa's death (C30). CH12 p2 row 5 ("Order: first demon war, then Soa's death, then Tedmond offers Dorian and Norman a dragon hunt").
C8. [C] TL#42 "Isaac is revived": "Years after the Freya incident … Warned by the Nezha, Tedmond vanishes willingly to stop him, and Isaac sends him into the void by instinct." → "Isaac is revived with Raisa's research; the revival triggers his first jump. Warned by the Nezha, Tedmond comes again, and Isaac sends him into the void by instinct." when "After 1512" → "After Soa's death (after 1512–1515)". CH12 p2 rows 4–5, p5, p6; IS16 §1.
C9. [C] TL#43 "Isaac becomes Khalid's puppet": "then is pulled through time without knowing how" → "Khalid had followed Tedmond to recruit him, finds him gone, and wipes Isaac's mind. Isaac frees himself by manipulating his own mind, the only human to beat Khalid, and goes on jumping across timelines and realms." IS16 §1; CH12 p5.
C10. [C] TL#49 "Arashi's tragedy": "Sent away by his brothers" → "siblings"; add "he kills 50 men; Amane shields Shigure under threat to their unborn twins; Yoshiko is given to Arashi; Kazumi is raised by Kanemori on lies." CH12 p7; PR16 p7. Era/date: H13.
C11. [C] TL#50 "The modern generation is born" (About 1945 to 1979): "Stitch and Victor around 1945 (est.), Corvani around 1970 (est.), Agnus in the 1970s (est.), and Kensho Arashi in 1979." → "Stitch and Victor around 1954; Corvani and Kensho Arashi around 1979." when → "About 1954 to 1979". Remove Agnus (B38). CH12 p4.
C12. [C] TL#52 "HWKS is founded" (About 1965–70 (est.)) → "Mid-1970s" (Robin, 16 Dec). CH12 p1 row Z, p4, p7, p13 row 98.
C13. [C] TL#58 "The second demon war" (About 1990–2004) → "20th century"; "The team breaks up, and Aeric falls back into the pocket dimension" stays ("reason hidden"). CH12 p4, p6.
C14. [C] TL#62 "The ECAP fracture" (2005): remove "and loses an eye to Alt David". CH12 p2 row 8, p7.
C15. [N] TL#62: "Victor's son dies" → "Victor's son, Ansel, dies"; add "Before vanishing Corvani leaves Yoshiko a mission to watch Stitch, DEW and ECAP." CH12 p7; PR16 p7.
C16. [N] TL#65 "The Covenant is born": add "His face is shown (two men with one face). The alt Cube goes to David first, but David was a double agent with Alt Ethan, who caught his play and took it." CH12 p8; LOG13 p3.
C17. [N] TL#67 "The lie of heroes" (S1): add "Ethan was admitted to a private university after about three years of trying. Yoshiko returns as Nyxia's lawyer, then manager, meeting Weston in disguise." CH12 p7.
C18. [N] TL#69 "The Cube passes to Nyxia": "Ethan apparently dies" → add "Stitch announces him dead and keeps him in an experimental chamber; the world believes he is dead from S1." CH12 p8 (Robin 15 Dec).
C19. [N] TL#72 "The ocean": add "Corvani is already one-eyed: Alt David took his eye inside the pocket dimension during S1." CH12 p8.
C20. [C] TL#85 "The forest" (S3): "Ethan and Elizah face off ('Your opponent is you') … Aariz fights Elizah" → pending H4; add regardless: "Aariz thinks Elizah is a changed Ethan; the philosophical clash triggers Ethan's consciousness; Ethan loses on purpose to give Aariz a goal." CH12 p9–10.
C21. [C] TL#98 "Aeric is assassinated" (S4 finale): "Alt David kills Aeric Valenheart to take the Aether siphon stone." → "Aeric is assassinated. He held the unlocked Aether siphon and is the one who gave the stone to Alt David; the order of the two scenes is not stated." CH12 p1 row AD, p9, p14 open check 3. Assassin: H10.
C22. [C] TL#99 "Arashi is killed": when "A Bloodline arc" → "Season 5 (shown at the present only)"; "Sloth" → "Sloth (Zenji)". CH12 p2 row 6, p9.
C23. [C] TL#100 "The Kurohana are slaughtered": when "A Bloodline arc" → "Bloodline 2"; add "The twin reveal is shown in both S5 and Bloodline 2"; names: Sloth (Zenji), Pride (Takamori), mother Amane. CH12 p2 rows A–B, p10.
C24. [C] TL#116 "Isaac fights beside the heroes": "who triggers it isn't fixed" → "it develops because nature's rules are being broken, including Alt Ethan coming to this universe and similar events". CH12 p1 row V, p11 (16 Dec).
C25. [C] TL#117 "The time loop": "and that he should rule" → "and that he must wipe everything and start from scratch; he begins to feel like the chosen one, and the arrogance starts there." Add "The last scene of the loop reveals Rahim; all his memories return at the end of BW1; he escapes the loop with Damian's help." IS16 §1; CH12 p11.
C26. [C] TL#121 "The legends return": "with Khalid, Aeric and young Niharo as possibles" → "with Khalid and young Niharo as possibles"? CH12 p11 and COR12 Part C list only Khalid and young Niharo. H2. Tedmond line stays (H1).
C27. [C] TL#126 "Ethan ends Isaac": "Every clan unites except the witches" — COR12 Part C: "comes from AI fan-thread wording and was never locked by Robin". Remove? H3.

### C28–C46. New events

| # | when | title | text | who | Source |
|---|---|---|---|---|---|
| C28 | Mythic age | Asetra and Balam | Jessy, the Balance host, loves Balam, the first Judgement bearer, and carries his child. Humans turn divine law against her; Balam seals her and is killed, and the unborn child is killed. | Asetra, Balam | CH12 p5; F:Asetra |
| C29 | After the Asetra war | Iqaris is betrayed | At the Mayan civilization, where humans portrayed demons for their own benefit, the demon hero Iqaris dies of the shock of being betrayed by his own species. He never performed a rebirth ritual; Malice, Elith, Diablo and Mephisto still thought he might reincarnate. One of Isaac's lives was his friend and was there. | Iqaris, Isaac Ezekiel, Malice, Elith, Diablo, Mephisto | IS16 §4; CH12 p5 |
| C30 | 1512–1515, after Soa's death | Tedmond's offer | Tedmond offers Dorian and Norman (not Eldrich) a dragon hunt. His real aim is to recruit them against Isaac. They refuse. | Tedmond, Dorian, Norman | CH12 p2 row 5, p6 |
| C31 | 1454/55 | Rahim and Raisa | Raisa is betrothed to Rahim Ibn Suleiman; Zaan bursts into the wedding and takes her away, so it never finishes. Rahim is one of Isaac's lives, and this is where he learns her research. | Rahim, Raisa, Zaan, Isaac | COR12 Part B; IS16 §1; CH12 p5 |
| C32 | 1455 | Khalid leaves for Italy | Khalid leaves for Italy by boat with Ramij. | Khalid, Ramiz Al-Ahd | KH16 p1 step 6; CH12 p5 |
| C33 | 1455 | Shina in the grave | Shina's soul came back weak; she lives on, conscious, in her grave, and Zaan never knows. (Audience sees only a finger twitch.) | Shina, Zaan | CH12 p2 row 7, p5 |
| C34 | 2003 | Iqaris's essence fails | Mephisto puts Iqaris's stored death-soul essence into the newborn Nur. It fails: Nur is Nur. | Nur, Mephisto, Iqaris | IS16 §4 (extends TL#60) |
| C35 | Before the Sentinels (Aariz 12–14) | Ethan's shelter | Ethan finds Aariz, whose beast nature has woken, and takes him into his shelter, where Nur also lives. Later Ethan sends him away to protect him; Aariz reads it as abandonment. | Ethan, Aariz, Nur | AAR Ep 7–8; CH12 p10 |
| C36 | Before the Sentinels | Ethan's university | His first admission failed; after about three years he is admitted to a private university, where the vow story is set. | Ethan | CH12 p2 row 2, p7 |
| C37 | Just before the Sentinels form | The café date | Weston's first date with "Hana", who is Yoshiko in disguise, spying on the team. He shows her what he is and still hasn't answered Ethan and Xinea's letter. | Weston, Yoshiko | CH12 p7; DATE |
| C38 | Season 2 | Evan Grant | During a city fight with an antagonist, Xinea sees her ex, Evan Grant, and they talk. | Evan Grant, Xinea | EV16 table |
| C39 | Before the S3 Aariz fight | The abandoned hospital | Nyxia, Elizah and Samuel (with Aariz) clear an abandoned hospital of hybrids; Elizah calls Nyxia "Darling" in her dark mode; Aariz says "Ethan?". | Xinea, Elizah, Samuel, Aariz | CH12 p1 row L, p8; NOISE |
| C40 | Season 3 | The first crack | After the chip is gone, Derek tells Grace "I feel too much now… I choose." | Grace, Derek, Samuel | CRACK; CH12 p9 |
| C41 | Season 4 | Concrete and silk | Samuel and Arzuna meet at a burning army camp while hunting DEW's demon-blood experiments; Saya brings Valeria's letter: Aariz is near the Beast Realm. | Samuel, Arzuna, Saya, Valeria, Aariz | CH12 p9; SILK |
| C42 | Season 4 | Weston learns the truth | Yoshiko is revealed to Weston; he denies it, then slowly accepts and fights his fear. (Scene still to be written.) | Weston, Yoshiko | CH12 p1 row AB, p9 |
| C43 | After Season 3 | Aariz and his mother | Aariz finds his mother gone, receives her necklace from his father, crosses into the beast realm and kills the old man who killed her. | Aariz, Elara, Julian, the old man | AAR Ep 9–12 (see H5) |
| C44 | Redline (1) | Corvani's team | The team forms unplanned from people acting solo against hybrids; Arvin brings the news of the seven families. It has no name. | Corvani, Arvin, Samuel, Ayaan | CH12 p1 row X, p10 |
| C45 | Redline | The money behind the team | Evan Grant, now a millionaire, sponsors the whole team (and later Nur's team). | Evan Grant | EV16 |
| C46 | Divine Beast | Azwain's father | Aariz ends Azwain's father, then returns knowing Ethan is dead. | Aariz, The Beast King | CH12 p10; PR16 p4 (see H5) |

---

## D. Abilities and techniques (only what the sources state)

| # | Character | Season / era | Ability or technique | Source |
|---|---|---|---|---|
| D1 | Ethan | S3 (Aariz fight) | His eye turns green, he floats holding wind sigils, and he fights Elizah to stop him killing Aariz ("I see, the Gale Warden! Finally decided to show up!") | DLG14 Aura #03 [R]; context per CH12 p9 |
| D2 | Ethan | BW2 | Wind Guardian mode; then Sky Guardian (wind and sky: thunder, storms, clouds) | CH12 p3, p11 (already in app) |
| D3 | Xinea/Nyxia | Pre-S3 episode | Dark mode, "full ability unlocked"; violent, aether "snaps" | CH12 p1 row M; NOISE parts 2–3 |
| D4 | Xinea/Nyxia | S4 | Capped for a season by the siphon stone Aeric gave Alt David | CH12 p9; PR16 p2 |
| D5 | Elizah | S2 | Catches Niharo's sword one-handed | CH12 p8; DLG14 Aura #01 |
| D6 | Samuel | S4 | The tie hardens into a blade mid-motion, can be thrown like a spear and used as a garrote | SILK ch. 1–2; DLG14 Aura #06 |
| D7 | Grace | S2 (the rooftop) | Blindfold burns away, left eye snaps open gold; a light arrow from a bow pins Arzuna | DLG14 Aura #13–15 [D] |
| D8 | Grace | Golden Court | Inside it nobody can use abilities, Grace included; only a holy weapon if the charged person violates the court or is extremely guilty; a proven charge strips abilities for a period; holy, light, creation-type, mostly defensive | CH12 p3 (already in app; restated) |
| D9 | Weston | Pre-S1 | Superspeed with white lightning on his fingertips; perception ("everything's moving through syrup"; "hear a heartbeat three streets away") | DATE ch. IV, VI |
| D10 | Weston | Own story | Time running through his white lightning | CH12 p13 row 20; PR16 p2 |
| D11 | Yoshiko | Pre-S1 to S1 | Disguise and spy craft, "not magic"; fast reflexes (catches the sugar packet) | CH12 p7; DATE ch. V |
| D12 | Yoshiko | — | Ofuda corpse manipulation (Shishōjutsu) and Arashi's patience | PR16 p3 (already in app) |
| D13 | Aariz | Age 13 on | Predator Sense: hears heartbeats through walls and across a yard; reads lies by heartbeat | AAR Ep 2, 5, 11 |
| D14 | Aariz | Age 13 on | Claws: nails "sharp as thorns"; later black, curved, gold-tipped claws | AAR Ep 6, 11 |
| D15 | Aariz | — | Beast instinct that "only knows hungry" (Ethan); could make him kill himself if untamed | AAR Ep 7; CH12 p10 |
| D16 | Arzuna | S4 | Beast-alertness from Aariz's blood; refuses demon blood and human blood | SILK ch. 1, 3 (H11) |
| D17 | Arzuna | S5 | Ends Maliha with the Lament Bite | app (unchanged) |
| D18 | Elara Maddox | — | Takes the shape of any beast "without effort, without limit" | AAR Ep 11 |
| D19 | The old man | — | Heals (a deer's leg, Aariz's ribs) | AAR Ep 11 |
| D20 | Isaac | Original life on | Witch magic and Aldercrest magic (source secret) | COR12 Part C; ISD12 §3 |
| D21 | Isaac | — | Sends people into the void (Tedmond by instinct, Grace by choice) | ISD12 §3 |
| D22 | Isaac | — | Involuntary jumps across timelines and realms, forward and backward, in sleep, after heavy loss | IS16 §1; CH12 p2 row 3 |
| D23 | Isaac | BW2 | Swaps his consciousness with any past-life variant at any time (reason and cost being written) | IS16 §1; CH12 p11 |
| D24 | Isaac | BW2 | Knows how to break summons: kills the summoner, not the summoned | ISD12 §3 |
| D25 | Khalid | 1455 → 1461 | Maphistoe pact at 14; full ability granted when he frees Asetra | KH16 p1 |
| D26 | Khalid | — | Curses through his blood; fails on Duskmoors (spirit origin) | KH16 p2; CH12 p3 |
| D27 | Aeric | — | Holds the unlocked Aether siphon | CH12 p3, p5 |
| D28 | Iqaris | Ancient | Mastered witch arts, which most demons cannot use | IS16 §4; CH12 p5 |
| D29 | Damian | BW1 | Helps Isaac escape the time loop | CH12 p11 |
| D30 | Soa | 1512–1515 | Double golden eyes; Athena's Judgement | CH12 p6 |

Not added: anything for Kaizen and Isagi ("Abilities and turning point not yet decided", PR16 p4); The Thread ("Members are undecided", PR16 p4).

---

## E. Deaths and status changes

The Codex marks these characters `alive` although the app's own text, and the sources, say they died. Each needs a `DEATH_EVENT` entry (Codex line 1537) and `status: dead` in the canon export; 0019 would set `entities.status` only where it is not staff-locked.

| # | Character | Death | Tie to event | Source |
|---|---|---|---|---|
| E1 | Niharo | Niharo Prime dies to Nilanjona and Zayn, S5 | TL#101 "Niharo Prime falls" | CH12 p9; PR16 p6 ("Dies in S5"); F:Niharo |
| E2 | Jada | Killed by Asetra, S2 | TL#84 "Jada is lost" | CH12 p8; F:Asetra ("Kills Jada") |
| E3 | Anna | Crucified, 1461 | TL#23 "Kelvan unmasked" | CH12 p5–6 |
| E4 | Ayesha (Khalid's mother) | Killed by Khalid, 1461 | TL#23 | CH12 p4, p6 |
| E5 | Marco | Killed by Khalid, 1461 | TL#23 | CH12 p6 |
| E6 | Mehnaz | Killed, 1461 | TL#23 | CH12 p6 |
| E7 | Abdul | Killed, 1461 | TL#23 | CH12 p6 |
| E8 | Ramiz Al-Ahd | Dies in Rome to a Borgia spear (~1455–58) | TL#22 or new | app desc; F:Khalid |
| E9 | Francisco (Nasab) | Killed by Hidden Ones assassins, 1455 | TL#20 | KH16 p1 |
| E10 | Ayesha Khatoon | Killed by villagers, 1454/55 | TL#19 | CH12 p5 |
| E11 | Abbas | Dies after betraying Zaan, 1454/55 | TL#19 | F:Zaan |
| E12 | Hisam | Killed by Khalid (date not stated) | new or none | app desc; CH12 p7 |
| E13 | Hassan | "Chose death rather than give it to Khalid" | none dated | app desc |
| E14 | Iqaris | Dies after the Asetra war | C29 | IS16 §4 |
| E15 | Balam (The Judgement bearer) | Killed ~380 BC | C28 / TL#2 | CH12 p5 |
| E16 | Isaac's father | Killed by Tedmond | TL#11 | COR12 Part C |
| E17 | Isaac's mother | Dies before witches raise him | TL#12 | COR12 Part C; IS16 §1 |
| E18 | Elina Quins | Grows old and dies (after 1520) | TL#40 | CH12 p6 |
| E19 | Prince of Demons | Killed by Agnus and Silas, second demon war | TL#58 | CH12 p6 |
| E20 | The Beast King | Killed by Aariz | C46 | app desc; CH12 p10 |
| E21 | Agnus's wife and daughter (Wajda, Tayma) | Ended by Zayn, S2 | TL#75 | CH12 p8; F:Zayn |
| E22 | Niharo's parents and sister (Edric, Liora, Wren) | Killed by a mob, 1692 | TL#45 | CH12 p6 |
| E23 | Arashi's wife (Amane) | Granted death by her daughters, Bloodline 2 | TL#100 | CH12 p10 |
| E24 | Alt Zayn | Died (Earth Prime) | none | app desc |
| E25 | Alt Xinea | Died (Earth Prime) | none | app desc |
| E26 | HWKS vice captain | Executed by Maverick #2 | TL#57 | CH12 p7; MAV |
| E27 | Ernesto Cruz | Dies (Mateo's story) | TL#109 or none | app desc; MAT |
| E28 | Rosario | Died when Mateo was a baby | none | app desc |
| E29 | Tomás Herrera | Road accident | none | app desc; CH12 p10 |
| E30 | Ansel (new) | Dies 2005 | TL#62 | CH12 p7 |
| E31 | Elara Maddox (new) | Killed by the old man | C43 | AAR Ep 11 |
| E32 | The old man (new) | Killed by Aariz | C43 | AAR Ep 11 |
| E33 | Kensho Arashi, Pride, Sloth (existing dead) | Death "when" "A Bloodline arc" → Arashi "Season 5"; Pride and Sloth "Bloodline 2" | TL#99, TL#100 | CH12 p9–10 |

Not changed: **Tedmond** stays alive (never dies; CH12 p13 row 12). **Rahim** stays alive ("lives on until the twist", IS16 §1). **Isaac**: the app has no `DEATH_EVENT` for him although TL#126 ends him; add `DEATH_EVENT["Isaac Ezekiel"]="Ethan ends Isaac"` (CH12 p11). **Damian**'s death already maps to "The legends return". `ALLOW["The legends return"]`: remove "Aeric Valenheart" only if H2 is approved.

---

## F. Organizations, institutes and the series catalogue

| # | Item | Change | Source |
|---|---|---|---|
| F1 | Series "Nur's demon-realm arc" (`series.ts` id …0007, SER0 `nur`, 0017 row) | Title → **To the Darkness**; description: drop "Its final name is open". | CH12 p1 row P, p4, p13 row 54 |
| F2 | Series "Between Worlds" timeline_note | "a Bloodline arc sits between Between Worlds 1 and 2" → "No 'Bloodline arc' exists: Bloodline 2 is its own series, slot undecided (before BW1 or alongside it). BW1 ends with Isaac escaping the time loop with Damian's help." | CH12 p2 row A, p4 |
| F3 | Series "Bloodline" | Add Bloodline 2: "Tedmond's story (where Isaac comes from), Arashi's prime, the Kurohana slaughter, Kaizen and Isagi, Mara." How to model it: H14. | CH12 p4, p10 |
| F4 | Corvani's team (ORGS0 `corvt` "Corvani's Redline Team", aka "Redline Team"; series.ts Redline description "Marcello Corvani's Redline team") | "It has no name (16 Dec)". H15. | CH12 p1 row X, p10; EV16 |
| F5 | HWKS (ORGS0 `hwks`) | Founded mid-1970s (confirmed); ends with Maverick #1's death; aka "Hybrid Warfare and Kinetic Specialists" stays (INST); MAV's older "Hybrid Assault, Warfare & Kinetic Specialists" is noted only. Retire INST's "1960s" and "ends with Maverick #3's death". | CH12 p7; INST §3; MAV part 1 |
| F6 | ECAP | Divisions (INST §4, lowest authority, nothing newer contradicts): Medical and Mutation, Combat Tech, Psychological (Ethan's psych file originated here). Public chairperson Stitch; real authority Victor; ECAP and DEW both ran the Sentinels. | INST §4; EV16 |
| F7 | DEW / the Old Order | Built on the old order (active by 1682). Programs named in INST: Velocity Genome Program (Lucan Vale), Silent Node (Riven Creed), Errorcore Prototype (Khalid's corrupted blood), "Perfect Sentinels". Add only the last two as new [N] facts, marked "org breakdown". | INST §5; CH12 p7 |
| F8 | The Covenant | Sigil: six-pointed (Man, Machine, Spirit, Blood, Mind, Void); creed "One Mind, One Motion"; Ethereal Splicing. Founded ~S1 window by Alt David, not from DEW (CH12 p13 row 48). Retire INST's "obtained the stone through Aeric's assassination" and "allied with Pride to kill Arashi" (CH12 wins). | INST §6; CH12 p13 |
| F9 | Hidden Ones (ORGS0 `hidden`, aka "The Forgotten Ones") | The Forgotten Ones are not the Hidden Ones (0017 removed the DB alias; the Codex ORGS0 still lists "The Forgotten Ones"/"Forgotten Ones" as aka). Remove those two aka; add a separate "Forgotten Ones" community (Dirham, Abbas; destroyed by the Ottomans). Founding date: H7. Modern camp is human-only; Valeria outranks Samuel there. | 0017 §1; CH12 p5, p8; INST §2 |
| F10 | Nullborn | Founded 1417 (Al-Ahd plus a secret clan); Rome cell 1458–1461; Borgia puppet; Anthony's rebuild on "One mistake. One strike. No forgiveness."; Arashi's refusal. Already mostly in app; add Anthony's creed. | CH12 p5; ISSA Part III |
| F11 | Obsidians | Formerly "The Umbral" (name discarded; already an alias). Members Yoshiko, Kazumi, Saya, later Kaizen and Isagi. No change. | CH12 p10 |
| F12 | The Unwritten | Isaac's organisation (Claude suggested in August; Robin accepted; CH12 p5 uses it). Add as an org if missing from ORGS0. | COR12 Part C; CH12 p5 |
| F13 | The seven families | "Ultimate human villains, modelled on real banking dynasties"; killed Mira and Corvani; names and third leader not decided. Add as an org (villain faction). | CH12 p11; ISD12 §6 |
| F14 | The Thread | Ethan's students plus new-gens; not Sentinels; members undecided. Add as an org placeholder. | CH12 p4; PR16 p4 |
| F15 | Nur's next-gen team | Sponsored by Evan Grant; Aariz joins later. Org name not given. | EV16; PR16 p4 |
| F16 | Atlas text: pocket dimension (`src/lib/nexus-atlas.ts` line 785, `src/components/lore-locations.tsx` line 118) | "Marcello Corvani arrived in 2005, lost an eye to Alt David" → lost the eye during S1. lore-locations also says Aeric "fell in 1354 AD and forged Kara Yazgi" there: Kara Yazgı was forged **before** the first stay. | CH12 p5, p8 |

---

## G. Dossier drafts

For `entities.stats.dossier` under the key `all` (season keys `seriesId:seasonNumber` can be split later). Fields: `story`, `codename`, `status`, `bloodline`, `philosophy`, `weapons`, `organizations`. **No `stats` numbers are proposed**: no source gives any, and inventing them is not allowed. Each dossier lists its sources; quotes are verbatim.

### G1. Ethan Thorne (outside name Robin)
- **Summary:** A hero whose weapon was always kindness; the world punished him for it, it killed him, and it is why he matters. (F:Ethan)
- **Origin:** Bangladesh. Moves from village to town; bullied for his dialect; neglected at home; talks to the wind, "Windy". Elizah forms as his imaginary "twin". His body rejected the Zaan and Khalid blood; Eldrich's childhood ritual made the alter-ego persona its host. Father a police officer (RAB) who outranked Agnus; an elder brother tormented him; his maternal grandfather knew Arashi. (F:Ethan; CH12 p7, p11)
- **Personality:** Calm; the calm comes from a vow made at university (CH12 p7). "I always mean what I say. It's a flaw." (AAR Ep 8)
- **Relationships:** Zayn (best friend since class 5); Xinea (final partner); Nilanjona; Grace; Weston (close friend); students Aariz and Nur. (F:Ethan; CH12 p7; AAR Ep 8)
- **Abilities by season:** S1 never uses wind as a weapon; S3 Gale Warden manifests in the Aariz fight (D1); S4 tames blood and wind; S5 beats the Wind Guardian at Yasnaya (announced, never rules); BW2 Wind Guardian mode; then Sky Guardian. (CH12 p9, p11)
- **Key events:** Shelter for Aariz and Nur (AAR); first university admission fails, ~3 years, private university (CH12 p7); S1 trial in chains, declared dead, kept in a chamber (CH12 p8); S3 loses to Aariz on purpose (CH12 p10); S4 Elizah returns inside him; Redline 1 dies refusing to kill a girl's father; BW2 restored by Grace's Judgement, ends Isaac, becomes Sky Guardian, recreates Elizah. (CH12 p9–11)
- **Key quotes:** "A joker always laughs because if he starts crying no one will stop him." (DLG14 Heart #08 [R]); "Wanting isn't doing. That's the whole thing." (AAR Ep 7); "…Trust yourself." (DLG14 Last Conversation #19 [D])
- **Status:** Returned (died Redline 1; restored BW2). Codename: Gale Warden; Wind Guardian (never rules); Sky Guardian.

### G2. Elizah
- **Summary:** Ethan's alter ego, later a second soul; "the devil who only ever existed to protect an angel." (F:Elizah)
- **Origin:** Born of bullying and neglect as an imaginary twin; host of the Zaan and Khalid blood through Eldrich's ritual; Stitch split him into a clone body in S1. (CH12 p11)
- **Personality:** Extroverted, charming, savage, brutal; eyes go blood red; messy hair means a serious Elizah. (F:Elizah)
- **Relationships:** Ethan (both are Ethan; CH12 p11); Zayn; Xinea ("Darling", H6; her feelings kept ambiguous, CH12 p1 row N); Samuel ("Ghost Boy", "Justice Head"); Corvani (friend); Damian; Valeria.
- **Abilities:** Hemokinesis and blood arts, Sanguine Shift, blood constructs. (app)
- **Key events:** S1 finale throws Ethan's body into the ocean, frees Derek; S2 catches Niharo's sword one-handed, "Daddy decay", revealed as alter ego; pre-S3 hospital episode; S3 fights Aariz, kills Pristine; S4 dies to Khalid by choice; Redline 1 in Ethan's body; BW2 judged an anomaly, does not resist. (CH12 p8–11)
- **Key quotes:** "Only dumb used to remain was Ethan." (DLG14 Savage #02 [R]); "Alright alright… justice head." (Savage #01 [R]); "Even the devil once was an angel." (Deep #06 [R])
- **Status:** Alive (inside Ethan). Codename: Omen.

### G3. Zayn Hayes (outside name Jubayer)
- **Summary:** "The man who always knows the truth first, and pays for keeping it." (F:Zayn)
- **Origin:** Elder son of Altan "Agnus" El-Mansur; taught "never break the natural rules"; red lightning through the El-Mansur genes Dorian carried. (F:Zayn)
- **Personality:** Knows more than he ever says; often feels like the real operator of the OG trio. (F:Zayn)
- **Relationships:** Ethan, Xinea (family), David (younger brother), Nilanjona, Grace, Weston.
- **Abilities:** Astrapo-Electrokinesis; Crimson Astrapo red lightning as execution mode.
- **Key events:** S1 leads with Xinea, tells David he is his brother; S2 kills Agnus, executes Norman, "…before the thunder" with Weston vs Lucan Vale; S3 named Dorian's spirit-heir; S4 steps up vs Arthur; S5 revives Weston, ends Niharo Prime with Nilanjona; Redline 1 loses Ethan, then Xinea. (F:Zayn; CH12 p8–9)
- **Key quotes:** "Don't kill them. They don't know the authority's actual face." (DLG14 Heart #10 [D]); "Welcome back, Velocity Beast." (Resolve #06 [R])
- **Status:** Alive. Codename: Duskblade, Black Knight.

### G4. Xinea / Nyxia (outside name Marufa)
- **Summary:** The next Balance host; "the most powerful soul in the SCU, who always believed humanity changes." (F:Xinea)
- **Origin:** A village girl; the Nullborn elders wanted her dead; Arashi refused and set Yoshiko beside her. (CH12 p7)
- **Personality:** Believes in humanity; terrifying when upset (Weston, DATE ch. VII).
- **Relationships:** Ethan; Zayn; Yoshiko; Valeria; Evan Grant (ex, her only partner before Ethan); Samuel (a spark before the Sentinels, never a relationship); Grace (the other half of the Balance). (EV16; CH12)
- **Abilities by season:** S1 aether leaks look like fire and healing; pre-S3 dark mode; S3 destroys Asetra, loses power; S4 capped by the siphon stone; S5 Judgement Reversal restores her, Aether Dominion finishes Alt David; after S5 gives up her power; BW2 her Aether pierces the void. (CH12; app)
- **Key events:** Trial in S1; Yoshiko as lawyer and manager; Redline 1 holds Ethan first; Valeria stages her death; hides in Aethmos; rescues Grace and Tedmond. (CH12 p7–11)
- **Key quotes:** "I'm not good at words. I hope you can read my eyes." (DLG14 Heart #09 [R]); "Say his name again." (Villain #17 [D])
- **Status:** Alive. Codename: Nyxia, Nyxia Prime.

### G5. Valeria (outside name Nawshin)
- **Summary:** "The ghost story the underworld tells about Anna, walking in a living woman's body." (F:Valeria)
- **Origin:** Al-Ahd line of Anna and Issabela; Hidden Ones and Arashi training. (F:Valeria; INST §2)
- **Personality:** Cold, few words, no flashy moves. (F:Valeria)
- **Relationships:** Xinea, Ayaan (love angle), Samuel, Saya (successor), Yoshiko.
- **Abilities:** Peak human; Shadow Step; Kara Yazgı. (app)
- **Key events:** S2 outranks Samuel at the Hidden Ones camp, her note seeds Echogrim; S3 kills Joe with Saya; S4 ends Khalid with Kara Yazgı; gives the sword to Saya before the Mateo fight and holds it back against Mateo; Redline 1 stages Xinea's death; Redline 2 guards Nerina and Tito, forms the Obsidians. (CH12 p8–10; PR16 p3)
- **Key quotes:** "Why?" … "What hands?" (INST §2, the execution scene; org breakdown, lowest authority)
- **Status:** Alive. Codename: Ravenblade. Organizations: Obsidians (leader).

### G6. Nilanjona (outside name Nisha)
- **Summary:** "The girl who healed a devil without ever knowing he existed." (F:Nilanjona)
- **Origin:** Saidpur; the Nezha water clan; mother Aleya, grandmother Saery, a cruel stepmother. (F:Nilanjona)
- **Personality:** Warm, childlike, kind, always smiling while hiding trauma. (F:Nilanjona)
- **Relationships:** Ethan; Zayn; Grace; the man from the mountain.
- **Abilities:** Hydrokinesis; Cryokinesis as Water Guardian (S5).
- **Key events:** S2 Water Guardian arc; S4 accepts the role; S5 returns with ice, ends Niharo Prime with Zayn. (CH12 p8–9)
- **Key quotes:** Elizah on her: "Damn she surely went through hard times, even the water turned hard." (DLG14 Funny #06 [R])
- **Status:** Alive. Codename: Velonda; Water Guardian.

### G7. Grace (outside name Ela)
- **Summary:** "The healer who couldn't save anyone the night it mattered most, and spent everything after learning to judge fairly." (F:Grace)
- **Origin:** A medical student; not an Aldercrest; the Judgement chose her and the pendant triggered it. (CH12 p8)
- **Personality:** Mature, introverted, calm, emotionally intelligent. (F:Grace)
- **Relationships:** Derek (partner); Ethan; Arzuna (best friend); Maliha; Samuel teases her.
- **Abilities:** Divine Healing; Golden Eye; Golden Court; Judgement Reversal; light arrow and bow (D7).
- **Key events:** Mall outbreak; S2 Golden Eye vs Arzuna; S3 the first crack with Derek, retires with him; S5 Judgement Reversal; BW2 voided first, sees Balam, returns with Tedmond and Xinea, restores Ethan. (CH12; CRACK)
- **Key quotes:** "You scared me more when you didn't feel anything." (CRACK ch. 4); "I won't kill what's already dead inside." (DLG14 Aura #15 [D])
- **Status:** Alive. Codename: Bearer of Athena's Judgement.

### G8. Weston Hale (outside name Rafi)
- **Summary:** The Velocity Beast, with his own standalone story of time running. (CH12 p11, p13 rows 17 and 20)
- **Origin:** El-Mansur and an unknown line (app). Does not know why abilities come to certain people. (CH12 p7)
- **Personality:** Earnest, clumsy, panic-joking, Barry Allen-style on dates; only dates normal humans for a secret reason. (LOG13 p3; CH12 p7)
- **Relationships:** Ethan (one of his closest friends); Yoshiko ("Hana"); Zayn.
- **Abilities:** White Lightning Drive; time running; dimensional running through Ayaan's tech (ages him). (app; CH12 p13)
- **Key events:** Pre-S1 café date with Hana; S2 vs Lucan Vale "I was the lightning…"; S4 learns Hana was Yoshiko; S5 revived by Zayn; his own standalone story. (CH12)
- **Key quotes:** "I was the lightning… before the thunder." (DLG14 Resolve #04 [R]); "I've always been fast at leaving." (DATE ch. VII)
- **Status:** Alive. Codename: Velocity Beast.

### G9. Damian Brown (outside name Rohan)
- **Summary:** "The most precise mind in the franchise, who did everything right and still paid with his life." (F:Damian)
- **Origin:** Aldercrest; his father's ritual stored Aldercrest abilities as cards. (app)
- **Personality:** Clean, technical, always three moves ahead. (F:Damian)
- **Relationships:** Eldrich (mentor); Elizah; Alistair (warned him).
- **Abilities:** Card magic; domains ("Black Box"); King card (copy of Eldrich's hybrid ability); pact summoning.
- **Key events:** S3 King card takes Eldrich's ability, helps kill Pristine; Redline 1 puts Elizah's soul into Ethan's body; BW1 helps Isaac escape the loop; BW2 summons the legends and is killed by Isaac. (CH12 p10–11)
- **Key quotes:** "The deal was with Mephisto." (DLG14 Villain #16 [D])
- **Status:** Dead (BW2). Codename: The Card Mage.

### G10. Rowan Colloway (outside name Fahad)
- **Summary:** "The strongest man in the room, who learned that grief weighs more than chains." (F:Rowan)
- **Origin:** Duskmoor through Silas; Mara once guided his mother. (CH12 p10)
- **Relationships:** Silas (mentor); Zaan (helped him lift Silas); Arthur.
- **Abilities by season:** Flame (pre-S1, no blue flame yet; CH12 p7), Red Rage, Silas's chains, Blue Flame (S4 Ep 11), Earth (S5, his own hard work).
- **Key events:** S1 kills Alt Rowan with Samuel; S3 defeats Silas; S4 Ep 11 ends Arthur alone. (CH12 p9)
- **Key quotes:** "A Duskmoor never kneels. A Duskmoor never falls back. A Duskmoor roars. A Duskmoor… NEVER GIVES UP!" (DLG14 Resolve #01 [D])
- **Status:** Alive. Codename: Red Saint.

### G11. Ayaan Siddique (outside name Ayman)
- **Summary:** "The boy who couldn't afford his dream school, who became the man who leads Redline." (F:Ayaan)
- **Relationships:** Victor (idol); Valeria (love angle); Samuel (trainer); Xinea.
- **Abilities:** Tech genius; Sentinel Frame suits; Weston's suit and dimensional-running tech.
- **Key events:** S1 man in the chair; S2 rejected by the Hidden Ones, Valeria's note seeds Echogrim; after S5 Alt David's world tech; Redline commanding lead; funded by Evan Grant. (CH12 p8; EV16)
- **Key quotes:** "The world contains proton, neutron, electron and moron." (DLG14 Savage #20 [R])
- **Status:** Alive. Codename: Echogrim.

### G12. Samuel Sterling (outside name Sammam)
- **Summary:** Peak-human super-soldier; "the man who makes experiments reconsider their life choices." (F:Samuel)
- **Personality:** Grumpy, not a robot (INSTR §4; CH12 p3); cold, strict, ego-driven; a Ronaldo fan.
- **Relationships:** Xinea (a spark, never a relationship; EV16), Ayaan, Valeria, Saya, Aariz, Derek, Arzuna, Ethan.
- **Abilities:** Ghost Sense; the hardened tie (D6).
- **Key events:** Inside DEW until Ethan's "death" (EV16); S2 nose-scar flashback and leak; stops Elizah killing Stitch; S4 meets Arzuna; Redline commanding lead; after Corvani's death ends 11 seven-families leaders. (CH12)
- **Key quotes:** "Some deserve eternal suffering. Let him be alive and suffer." (DLG14 Savage #17 [R]); "You've got demonic blood in your system. Let's see how it bleeds." (Aura #07 [D])
- **Status:** Alive. Codename: Ghost-01.

### G13. Arzuna
- **Summary:** Infected at the mall and "killed"; an anti-hero from S3; Maliha's executioner in S5. (CH12 p7–9)
- **Origin:** Infected at the mall outbreak; takes Tareq through the fourth-floor glass. (CH12 p7)
- **Personality:** Predator who is "trying to be better" (Samuel, SILK ch. 1).
- **Relationships:** Grace (best friend, F:Grace); Maliha; Samuel; Aariz (H11).
- **Abilities:** Vampiric hybrid; Blood Resonance; Azure Revenant State; the Lament Bite.
- **Key events:** S2 captures Maliha, faces Grace; S3 anti-hero; S4 meets Samuel; S5 kills Maliha. (CH12 p8–9)
- **Key quotes:** "Funny thing, this was my grave. Now it's your stage." (DLG14 Villain #21 [D]); "You talk too much for a ghost." (Funny #21 [D])
- **Status:** Alive. Codename: The Blue Lament (unofficial).

### G14. Derek Miles
- **Summary:** "The soldier who was made to stop feeling." (F:Derek)
- **Personality:** Like Bucky, not a saint (INSTR §4; CH12 p3); awkward and gentle when free (CRACK).
- **Relationships:** Grace; Ethan; Samuel; Elizah; Corvani.
- **Abilities:** First Ichor subject; Vanguard Pistol.
- **Key events:** Shot at the mall; DEW chip with Anthony's essence; S1 freed by Elizah; S2 sides with Stitch; S3 chip removed, retires with Grace; S5 returns; Redline acting lead, later a leader; fights Mateo. (CH12; F:Derek)
- **Key quotes:** "I feel too much now." / "I choose." (CRACK ch. 4)
- **Status:** Alive. Codename: Vanguard; Vanguard-X.

### G15. Aariz Maddox (outside name Ariyan)
- **Summary:** "The Loud Boy and the Wolf Beneath" (AAR title). The anti-hero who learns kindness through grief. (CH12 p10)
- **Origin:** A countryside town on the edge of the jungle. Loud at school because noise at home got his mother hurt. Mother Elara, a beast-realm shapeshifter; father Julian. (AAR Ep 1)
- **Personality:** Loud, funny, reckless; "wrong is wrong, no need for kindness" (CH12 p10).
- **Relationships:** Ethan (teacher; sent him away); Nur; Samuel (guided him in DEW, F:Samuel); Arzuna (bite, H11); Tunde, Amara; Colonel Biscuit; the wolf; half-brother Ayo.
- **Abilities:** Bestiakinesis and hyperkinesis (app); Predator Sense, claws (D13–D14).
- **Key events:** Age 13: wakes, finds Ethan's shelter, is sent away; S3 fights Elizah, thinks he is a changed Ethan; vanishes; finds his mother gone, crosses into the beast realm, kills the old man; Divine Beast: ends Azwain's father; returns knowing Ethan is dead; meets Ethan again in BW2; joins Nur's team. (AAR; CH12 p10–11)
- **Key quotes:** "…no way. That's my full-morality, lecture-me-about-ethics teacher… Ethan?" (NOISE part 6); "Wrong is wrong, thought Aariz. No need for kindness." (AAR Ep 11)
- **Status:** Alive.

### G16. Nur
- **Summary:** Demon by birth who chooses humanity; lead of "To the Darkness". (CH12 p4, p7)
- **Origin:** Born 2003 of a Mephisto deal; his father paid with his life; Iqaris's essence put into him failed. (CH12 p7; IS16 §4)
- **Personality:** Neat, quiet, precise (AAR Ep 8).
- **Relationships:** Ethan (teacher); Aariz; Mateo (saves him from Mephisto's deal, TL#119); Evan (sponsor).
- **Abilities:** Blood Magic he refuses to use.
- **Key events:** Ethan's shelter; refuses to believe Ethan is dead; leads To the Darkness. (AAR; CH12 p4)
- **Key quotes:** "You love him as much as you love me." (AAR Ep 8)
- **Status:** Alive.

### G17. Agnus (Altan "Agnus" El-Mansur)
- **Summary:** A tragic antagonist (Robin, 14 Dec): a guardian turned puppet who dies at his son's hands. (PR16 p5)
- **Origin:** El-Mansur; lived about 500 years, had children late. In public a police officer, junior to Ethan's father. (CH12 p6; F:Agnus)
- **Personality:** Silent authority; grumpy, dry, never loud; speaks freely only with Silas. (F:Agnus)
- **Relationships:** Zayn, David, Wajda, Tayma; Silas.
- **Abilities:** Qahr al-Wujud; Call of Sharpness; Gladiokinesis; Cube-enhanced body.
- **Key events:** Second demon war (20th century) with Silas kills the Prince of Demons; holds the Cube; Niharo attacks his family; Asetra's puppet; killed by Zayn in S2; summoned in BW2. (CH12)
- **Key quotes:** "Never break the natural rules." (F:Zayn)
- **Status:** Dead (S2). Codename: Dread Walker.

### G18. Tedmond Duskmoor
- **Summary:** "The dragon hunter who spared a weeping dragon, shook Diablo, and walked away from his own son to stop a boy he had already killed once." (F:Tedmond)
- **Relationships:** Silas, Mara; Freya; Isaac; Khalid (failed blood mark).
- **Abilities:** Blue Flame and raw skill; outlives normal humans (spirit and dragon blood). (app; CH12 p3)
- **Key events:** Kills Isaac's father and Isaac; 1465 spares Freya; 1508–1512 fights Diablo once; after Soa's death offers Dorian and Norman the hunt; voided by Isaac; rescued by Xinea with Grace in BW2; not summoned (ruling). (CH12; H1)
- **Status:** Alive. Codename: The Dragon Hunter.

### G19. Silas Duskmoor
- **Summary:** "A storm that tells you it's coming, and dares you to stand there." (F:Silas)
- **Personality:** Loud authority. (F:Silas)
- **Relationships:** Tedmond, Mara, Agnus, Rowan, Dorian (idol).
- **Abilities:** Blue Flame; heavy chains.
- **Key events:** 1517–1520 hunts Pristine; second demon war (20th century) with Agnus; S2 meets Rowan; S3 beaten by Rowan, killed by Arthur; summoned BW2. (CH12)
- **Key quotes:** "Correction! You killed them! There is a difference, dumbshit!" (DLG14 Funny #11 [R], non-canon example scene)
- **Status:** Dead (S3). Codename: Seraph of the Ash; Dragon Slayer.

### G20. Eldrich Aldercrest
- **Summary:** "The man who outlived everyone he loved, and died smiling because the future finally made it." (F:Eldrich)
- **Origin:** Born 1494, son of Steven; cursed half-demonic by Khalid right after 1516. (CH12 p6)
- **Personality:** A scared child who became a noble, clever idealist; a little lazy. (F:Eldrich)
- **Relationships:** Dorian, Norman, Soa, Elina, Damian.
- **Abilities:** Aldercrest magic blended with demonic magic; undetectable as a caster.
- **Key events:** 1516; keeps the graves; leads the second demon war team; Ethan's childhood ritual; S3 dies at the graves. Not part of Tedmond's offer (CH12 p1 row AF).
- **Key quotes:** "I can finally rest. You still can't." (DLG14 Deep #01 [R]); "You aren't gone. You've simply become many people." (Graves #03 [D])
- **Status:** Dead (S3). Codename: The Warden.

### G21. Dorian Cross
- **Summary:** "The man who hated every throne, and sat on one to hide the world's most dangerous secret." (F:Dorian)
- **Origin:** Born 1493; El-Mansur by blood; last carrier of red lightning before Zayn.
- **Personality:** Dante-type, savage, funny, fearless. (F:Dorian)
- **Key events:** First demon war "madness"; Soa's death; joins the Nullborn young (19–22); refuses Tedmond's offer; 1516 hides the Cube in the throne, scars Khalid, dies. (CH12 p6)
- **Key quotes:** "I don't want a crown to be the leader. I want the throne to be the king." (F:Eldrich §2)
- **Status:** Dead (1516). Codename: The Red Lightning.

### G22. Zaan al-Murad
- **Summary:** "The monster who only ever wanted to be human." (F:Zaan)
- **Origin:** Born 1428; expelled prodigy; revival research. (F:Zaan; CH12 p4)
- **Relationships:** Raisa, Shina, Grandma Ayesha Khatoon, Hisam, Abbas, Dirham; Khalid; Ethan (heir).
- **Abilities:** Blood regeneration; berserk strength; original Sanguine Shift.
- **Key events:** 1454/55 tragedy; takes Raisa from her wedding to Rahim; meets young Khalid by the river; Hisam buries him; S3 on no team, helps Rowan; S4 dies with Shina after Khalid's death. (CH12 p5, p9)
- **Key quotes:** "Let me be sealed. Let the dead stay dead. I am no savior. I was just… tired." (DLG14 Heart #03 [D]); "The weight of your sadness is heavier than iron." (Heart #04 [D])
- **Status:** Dead (S4). Codename: The Cursed Prodigy, the First Sentinel.

### G23. Khalid (Kelvan)
- **Summary:** "The boy everyone believed was broken, who was choosing the dark the whole time." (F:Khalid) Calculating, not broken. (KH16 p1)
- **Origin:** Born 1441, Istanbul; father Nasab (Francisco), mother Ayesha. Pact at 14. (KH16)
- **Relationships:** Issabela (loved, never above the key); Pristine (daughter); Ramiz; Freya; Zaan.
- **Abilities:** Abyssal Blood Dominion; Umbrakinesis; curses through blood; personas and clones.
- **Key events:** 1455 order (KH16); Rome cell at 17; 1461 cathedral night unseals Asetra at 20; ~1511 kills Piedro; 1516 scarred by Dorian, curses Eldrich; kills Freya; S3 kills Eldrich; S4 ended by Valeria. (CH12)
- **Key quotes:** "Father's dead. Don't care." (Kelvan's journal, KH16 p1); "You fight well. You deserve to suffer forever." (DLG14 Villain #04 [R]); "I don't like lies, Freya." (Villain #01 [R])
- **Status:** Dead (S4). Codename: Kelvan.

### G24. Issabela (Zaynab)
- **Summary:** "The commander who wore two names." (ISSA Part I)
- **Origin:** Al-Ahd, daughter of Ramiz; Muslim; same age as Khalid. (ISSA)
- **Personality:** Fire to Anna's ice; after Rome, mechanical; mercy brings her back. (ISSA)
- **Relationships:** Khalid; Anna (sister); Anthony; Piedro (husband); Madhobi.
- **Abilities:** Daggers, sword, chain; silent kills.
- **Key events:** Leads the Rome cell; 1461 finds Anna crucified; hunts Zaan; learns Khalid's truth; demoted; spares the mentor and Piedro; marries and retires; dies ~1511. (ISSA; CH12 p6)
- **Key quotes:** "We all carry our ghosts, Khalid. Some just bleed louder than others." (ISSA p9)
- **Status:** Dead (~1511). Codename: Zaynab.

### G25. Marcello Corvani
- **Summary:** "The SCU's proof that being human can be enough." (F:Corvani)
- **Origin:** Born ~1979; taken by Stitch from a burned slum; the Navy "Whale" incident. (CH12 p7)
- **Relationships:** Stitch ("father"), Victor ("uncle"), Orion, Yoshiko, Aeric, Elizah, Nerina, Tito.
- **Key events:** Early 2000s takes Orion; 2005 enters the pocket dimension; S1 loses an eye to Alt David there; S1 finale returns; Redline team (no name); spares the third leader; killed in Redline 2. (CH12)
- **Key quotes:** "…Define sat on." (DLG14 Funny #23 [D])
- **Status:** Dead (Redline 2). Codename: The Whale.

### G26. Niharo
- **Summary:** "A kind boy who obeyed every rule … until the people they served let the world burn him." (F:Niharo)
- **Origin:** Born 1682 to Edric and Liora; sister Wren; burned at ten in 1692. (CH12 p6)
- **Relationships:** Kael Agharri; Freya; Arthur.
- **Abilities:** Fire and flame; Omni-Ergon, vessel of all elements (S5).
- **Key events:** Attacks Agnus's family; S2 leads the New Sentinels; S5 villain; Niharo Prime dies to Nilanjona and Zayn. (CH12)
- **Key quotes:** "You are all sane — you deserve heaven. But remember... even heaven demands death." (DLG14 Villain #15 [R])
- **Status:** Dead (S5) (E1). Codename: Hell Walker.

### G27. Aeric Valenheart
- **Summary:** "The man whose blades outlived every hand that held them, including his own." (F:Aeric)
- **Abilities:** Cursed-weapon binding (Kara); unlocked Aether siphon.
- **Key events:** Forges Kara Yazgı before 1354; first stay from 1354; second demon war; second stay; meets Corvani and Zaan; S1 finale returns; gives Alt David the stone; assassinated end of S4. (CH12)
- **Key quotes:** "…Who sat on the right piece." (DLG14 Funny #22 [D])
- **Status:** Dead (S4). Codename: The Cursesmith.

### G28. Alistair Quinn
- **Summary:** A man who traded his place in two women's memories for their happiness. (F:Alistair)
- **Origin:** Born ~1850–60, England; crossed from the 1880s to the present (~140 years, not centuries). (COR12 Part D)
- **Relationships:** Eveline, Raya, Damian, Eldrich.
- **Key events:** Mephisto deal; the smile; Eveline's suicide; Raya killed by an Aldercrest; Raisa's research; Redline "interview"; predicts Damian's death. (CH12 p6, p10)
- **Key quotes:** "Almost everyone." (F:Alistair)
- **Status:** Alive. Codename: The Smiling Man.

### G29. Asetra (Jessy)
- **Summary:** "Balance that broke its one law by loving." (F:Asetra)
- **Relationships:** Balam; Shina (vessel); Xinea.
- **Key events:** Loves Balam; sealed ~380 BC; unsealed 1461 by Khalid; S1 kills Alt Ethan; S2 puppets Agnus; S3 destroyed by Nyxia; BW2 inspires Xinea. (CH12)
- **Status:** Dead (S3). Codename: The Sealed Balance.

### G30. Freya
- **Summary:** "A dragon who never wanted war with humans, who loved the wrong two men." (F:Freya)
- **Key events:** ~50 BC enters; 1465 spared by Tedmond; Pristine 1498; Arthur 1692; killed by Khalid. (CH12)
- **Key quotes:** Khalid to her: "I don't like lies, Freya." (DLG14 Villain #01 [R])
- **Status:** Dead (after 1692). Codename: The Dragon Mother.

### G31. Isaac Ezekiel
- **Summary:** "Every realm. Every system. The problem." (ISD12) A good man forced into villainy. (IS16)
- **Origin:** Human; witch mother; Thessavar; The Unwritten; killed once by Tedmond; revived with Raisa's research. (IS16)
- **Personality:** The smartest character in the SCU; Doom-type. The arrogance starts when he decides to wipe everything. (ISD12; IS16)
- **Relationships:** Mira, Stitch and Victor (HWKS life), Raisa (as Rahim), Iqaris, Tedmond, Khalid, Mateo, Damian, Grace, Xinea, Ethan.
- **Abilities:** D20–D24.
- **Key events:** Jumps; HWKS life and Mira's death (the scar); Rahim; time loop; BW1; BW2; ended by Ethan. (IS16; CH12)
- **Key quotes:** None confirmed by Robin. Two Mateo Ep 23 lines are flagged for decision (ISD12 §9; H20).
- **Status:** Alive in the Codex; ended in BW2 (add death mapping, Section E note).

### G32. Yoshiko Arashi (cover name Hana)
- **Summary:** Arashi's daughter, a spy and "good disguiser (not magic)", Xinea's protector, later an Obsidian. (CH12 p7, p10)
- **Origin:** Daughter of Arashi and Amane; twin of Kazumi; raised by Arashi, then unknowingly by Corvani. (CH12 p7)
- **Personality:** Patient, restrained; "a good deal more dangerous than she looked" (DATE ch. VIII).
- **Relationships:** Xinea (protects her), Weston, Valeria, Kazumi, Mashiho, Samuel (calls her move a betrayal).
- **Abilities:** D11–D12; Chaos and Order commands.
- **Key events:** Café date as Hana; S1 lawyer and manager; S2 revealed in the Saya vs Valeria fight, takes Nyxia to Arashi; S4 reveal to Weston; S5 and Bloodline 2 twin reveal and Kurohana slaughter; Obsidians. (CH12)
- **Key quotes:** "If idiots could fly, this world would have been an airport." (DLG14 Funny #08 [R]); "I don't really like fast, Weston." (DATE ch. VIII)
- **Status:** Alive.

### G33. Evan Grant (outside name Mubasshir)
- **Summary:** "The ordinary man behind the money." (EV16)
- **Relationships:** Xinea (ex; she ended it); later her good friend.
- **Key events:** S2 first seen; Redline sponsor; sponsors Nur's team. The reason he pulled away is kept secret. (EV16)
- **Status:** Alive. No abilities.

### G34. Mateo Cruz (formerly Javed)
- **Summary:** A man who cannot die, and not truly a villain. (CH12 p14 row 105)
- **Origin:** Ricardo betrays Ernesto; Tomás dies; a 9–9.5 month time jump; the job; paralysed father; Lucía leaves; the knife death; cancer; saves Paloma while Ethan is alive; a DEW-connected doctor brings him back; mercenary years; Isaac hires him almost 3 years after the resurrection; the restaurant. 19 in Eps 12–14. (CH12 p10)
- **Personality:** His humour arc is a story-specific decision (INSTR §4); mocks heroes by their titles (INSTR §4).
- **Relationships:** Ernesto, Lucía, Tomás, Paloma, Isaac, Valeria, Derek, Nur.
- **Abilities:** Regeneration through cancer fused with Ichor; ages; full ability a secret.
- **Key quotes:** "Is there something wrong with the soup?" (DLG14 Funny #18 [D], Ep 21); "I would like it noted that I was not trying." (Funny #19 [D], Ep 7)
- **Status:** Alive.

### G35. The Maverick line (Sean Stone, Adrian Kessler, Idris)
- **Sean Stone (Maverick #1):** British captain, 43 when he founds HWKS (mid-1970s); after six of seven members are killed by corrupt officials he becomes Maverick, kills the official who authorised HWKS, is captured by his own team, and is killed in transit on his vice captain's orders. The world is never told who Maverick was. Dead. (CH12 p7; MAV part 1)
- **Adrian Kessler (Maverick #2):** Kills the vice captain, becomes Stitch's hardest fail, vanishes; not Russian. Alive (vanished). (CH12 p7; PR16 p7)
- **Idris (Maverick #3):** Young, voiceless, speaks through a device; works with Redline; "Negative. Quite the opposite." The note later hands Arvin the same two words. Alive. (CH12 p7; MAV part 3)

Also drafted from the same sources if wanted: Kensho Arashi (B77–B78), Pristine, Norman, Gabriel, Arthur, Stitch. They have no new material beyond B and C.

---

## H. Needs Robin's decision

H1. **Tedmond in the BW2 summons.** CH12 p11 (16 Dec), COR12 Part C (12 Dec) and ISD12 §4.10 list "Agnus, Silas, Tedmond, Eldrich, Arthur". Your ruling: Tedmond is not summoned; he isn't dead. The app follows the ruling. Keep the ruling and correct the chronicle?

H2. **Aeric as a possible summon.** App TL#121 and `ALLOW` list "Khalid, Aeric and young Niharo as possibles"; CH12 p11 and COR12 Part C list only "Khalid and young Niharo". Remove Aeric?

H3. **"Every clan unites except the witches"** (app TL#126). COR12 Part C: AI fan-thread wording, never locked by Robin. Remove it?

H4. **S3 Ethan vs Elizah.** CH12 (16 Dec) row 29: "Mindscape version retired; the philosophical trigger inside the Aariz fight is canon", and p9: "inside the Aariz fight, Elizah is in his own body but the consciousness is Ethan's". The app still has the 11 Dec forest face-off ("Your opponent is you", Zaan stops them; TL#85), and DLG14 (14 Dec) still lists the "Season 3 opener, in the dark place" lines and "I forgive you" (Aura #05, Ethan × Elizah #01–#03), which CH12 p9 retires. Does the forest face-off survive? Which DLG14 lines stay usable, and where does "Xinea is fine…" now sit?

H5. **The old man in Aariz's origin.** AAR Ep 11–12: an unnamed beast-realm elder who killed Aariz's mother and had "that mission to the human world"; Aariz kills him in the beast realm. App: the Beast King (Azwain's father) is "killed in the human realm by Aariz"; CH12 p10: Aariz "ends Azwain's father" in Divine Beast. Is the old man the Beast King? If so, which realm is right?

H6. **"Darkling" or "Darling".** CH12 row M: "'Darkling' … 'Darling', said to Nyxia in her dark mode". Is the word spelled "Darling" from now on, or is "Darkling" kept as the spelling and "darling" its meaning?

H7. **The Hidden Ones' founding.** KH16 p2 retires "founded around 1455 to 1470 after Zaan's story" (assassins already exist ~1455 and kill Nasab). KH16 step 3: Zaan has Hisam bury him. CH12 p5 still says "Zaan later names the Hidden Ones". F:Zaan: "1455–1470 Builds and names the Hidden Ones". When and how does Zaan name them if he is buried in 1455? What date and text for TL#21?

H8. **"Working alongside Rahim"** (KH16 p1, about Nasab). Older timelines spell Ramiz "Rahim Al Ahd" (ISSA Part IV), and Ramiz and Francisco were sent together in 1429 (CH12 p5). Is this Ramiz Al-Ahd, or Rahim Ibn Suleiman (Isaac's life)?

H9. **Aethmos.** ISD12 §1 (12 Dec): Thessavar's "ivy-covered ruin" is Aethmos. App TL#0: Aethmos is Asetra's hometown "in the time of the Maya". Are both true?

H10. **Who assassinates Aeric, and when he gives Alt David the stone.** F:Aeric (11 Dec) names Alt David; CH12 (16 Dec) says only "Aeric is assassinated" and that Aeric gave him the stone; CH12 open check 3: scene order not stated. Keep Alt David as the assassin?

H11. **Arzuna and Aariz.** SILK: Arzuna bit Aariz earlier in a deep forest and his blood gives her beast instincts. SILK's notes: not cross-checked ("the earlier Arzuna and Aariz bite meeting"). Canon?

H12. **Which four siblings Arashi killed.** CH12 p9: "having killed four of his siblings". Pride and Sloth die later in Bloodline 2, so by elimination the four are Lust (Shigure), Greed (Kanemori), Envy (Kuzuha) and Gluttony (Ine). This is an inference. Mark them dead?

H13. **Date of Arashi's tragedy.** App TL#49: "20th century". Arashi was born ~1979 and the twins were toddlers in 2005 (CH12 p2 row 9, p4), so the tragedy (before their birth) is likely ~2000–2003. Move it to "Early 2000s"?

H14. **Bloodline 2 in the series catalogue.** CH12 p4: "Bloodline 2 is its own series", slot undecided. Model it as Season 2 of the existing "Bloodline" row, or as a separate series row?

H15. **Corvani's team name.** CH12 row X (16 Dec): "It has no name." The app has the org "Corvani's Redline Team" (aka "Redline Team") and describes the Redline series as "Marcello Corvani's Redline team". Rename to "Corvani's team" and drop the alias?

H16. **Renaming cards to the new names.** Rename "Pride" → "Takamori" (etc.), "Maverick #3" → "Idris", "The Judgement bearer" → "Balam", and split the combined family cards; or keep the current card names and add the new names as aliases? PR16 p7 notes Kessler's and Idris's names are "never revealed in canon so far", so showing them may be a spoiler.

H17. **Real-name column for Derek ("Rifat"), Dorian ("John"), Eldrich ("Liam").** CH12 p3 and LOG13 p3 call them retired draft names, not outside names like Robin = Ethan. Blank them (keep as aliases)?

H18. **Placement of the hospital episode.** CH12 p8 puts "the Nyxia, Elizah and Samuel episode" in the S2 section, "before the S3 Aariz fight". End of S2, or early S3?

H19. **"Hana Yoshida".** DATE marks "Yoshida" as Claude's proposal. CH12 confirms only "Hana". Use "Hana" alone?

H20. **Isaac's lines.** ISD12 §9: "I want someone who cannot be removed." and "I do not like people to be surprised by what I know…" (Mateo Ep 23) are flagged for your decision. Use them as Isaac's quotes?

H21. **Maverick #3 note in "Redline S3".** MAV (undated) places the "Quite the opposite" note in Redline S3; the app's Redline has two seasons. Is there a Redline 3?

H22. **Weston and Khalid.** WT (AI chat): Weston "was the first to turn tail and sprint" when Khalid appeared. Not in any dated source. Canon?

H23. **Second demon war years.** The 11 Dec files say ~1990–2004; CH12 says "20th century". This list applies "20th century" (B39, C13). Confirm.

H24. **Agnus's age.** CH12 p6 (13 Dec): about 500 years. F:Agnus: born 1970s and a police officer junior to Ethan's father. B38 drops the birth date and keeps the police job. Confirm that both hold (a 500-year-old serving as a modern police officer).

**Not applied (older AI org breakdown, retired by newer canon; no decision needed):** INST says HWKS was founded in the 1960s (CH12: mid-1970s), Maverick #2 was a "suspected Russian operative" (not Russian), HWKS ends with Maverick #3's death (retired, CH12 p7), Orion was taken in the 1990s (early 2000s), "Lucen Vale" (Lucan Vale), Zaan "dies peacefully in Season 3" (S4), the Covenant "allied with Pride" to kill Arashi (Sloth kills him), Alt David got the stone "through Aeric's assassination" (Aeric gave it), and Stitch stranded Orion's team "in a pocket dimension" (another realm). AQ says Alistair crossed "centuries" (COR12: ~140 years).

---

## I. Implementation plan (after approval)

1. **`src/lib/scu-cast.ts`**: update ROWS for B-items (Ethan, Elizah, Xinea, Valeria, Grace, Weston, Damian, Ayaan, Samuel, Derek, Arzuna, Nur, Aariz, Agnus, Tedmond, Silas, Eldrich, Dorian, Zaan, Shina, Khalid, Francisco, Ayesha, Anna, Issabela, Rahim, Isaac, Isaac's parents, Iqaris, Corvani, Alt David, Aeric, Arashi, Yoshiko, Kazumi, Mashiho, Kaizen, Isagi, Amane, Stitch, Victor, the Mavericks, Evan, Mateo, Arvin, Asetra, Balam, Soa); add the A-rows that are approved, in story order. The 160-row count changes, so the cast tests and `0014` comparison test must be updated in step (0014 itself is never edited).
2. **`codex/codex.base.html`**: CAST (line 530) to match; TL.EV changes C1–C27 and new events C28–C46 (line 1182); `DEATH_EVENT`/`ALLOW` (lines 1537–1539) for Section E; BL nodes/edges for Kurohana names, Balam, Amane, Wajda/Tayma, Edric/Liora/Wren; ORGS0 (line 2029) for F4, F9, F12–F15; SER0 (line 1782) for F1 and F3. Then `npm run build:codex && npm run export:codex-canon` (keep `baselineAt`; no `--rebase`).
3. **`src/lib/series.ts`**: F1–F3 (Nur arc title, Between Worlds note, Bloodline 2). Update `src/lib/character-merge.test.ts`, which names "Nur's demon-realm arc".
4. **`src/lib/adminLoreSync.ts` `CHARACTER_ALIAS_MAP`**: per H16, e.g. `takamori`, `shigure`, `kanemori`, `zenji`, `kuzuha`, `ine`, `amane`, `balam`, `idris`, `hana` (→ yoshiko arashi), `wajda`, `tayma`, `edric`, `liora`, `wren`, `nerina`, `tito`, `ansel`; plus `entity_name_aliases` rows in the migration. Mind that `ine` and `hana` are short: match whole normalized names only (the map already does).
5. **Atlas text**: `src/lib/nexus-atlas.ts` line 785 and `src/components/lore-locations.tsx` line 118 (F16).
6. **New migration `drizzle/migrations/0019_lore_update_16_dec.sql`**, idempotent and merge-safe like 0017/0018: merge changed and new cast rows by exact name, alias key or `entity_name_aliases`; fix seed text only while it still holds the old value; set `status` for Section E only where `status` is not in `locked_fields`; update the series rows (…0006, …0007, …0003) only while they hold the 0017 text; add org rows if the orgs table is used; never delete, never touch locked fields. Generated from the updated `scu-cast.ts`/`codex-canon.json` with a test that keeps them in step (as 0018 does).
7. **Dossiers (Section G)**: write `entities.stats.dossier.all` fields through the checked staff write path or the migration, filling only empty, unlocked fields; no `stats` numbers.
8. **AGENTS.md**: one line for this update (sources, precedence, migration 0019), replacing nothing else.
9. **Checks**: `npm test` (cast, story-dataset, character-merge, ability-fx tests), `npm run build`, and a Codex continuity pass (the `continuity()` check on line 1634 reports people who appear after their death).
