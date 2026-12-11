# SCU lore update, 10–11 Dec 2026: change list

This list compares the lore in `lore-dec/` with the app data. No app files were edited.

## How to read this

**Precedence used.** Where a PDF and the app disagree, the PDF wins. Where PDFs disagree, 11 Dec beats 10 Dec.
- **11 Dec:** the 29 per-character "Complete Story File" PDFs.
- **10 Dec:** `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`, `SCU_Characters_Full_Profiles_Part_2.pdf` and `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`. The Chronicle says it overrides the Canon Report.
- **Undated:** `characters_2_updated.txt`, the pasted older chart plus its death chart. It is used only where nothing newer speaks. The 10 and 11 Dec PDFs explicitly retire several of its entries.

**Tags.** `[C]` marks a contradiction: the app value is wrong per the source. `[N]` marks a new fact: the app has nothing, or less.

**Where each kind of field lives.**
- **CAST:** each cast field lives in three places that must stay in step:
  - `src/lib/scu-cast.ts` `ROWS` (name, realName, title, bloodline, abilities, group)
  - `codex/codex.base.html` `CAST` (line 530)
  - `src/generated/codex-canon.json` `cast`, regenerated with `npm run build:codex && npm run export:codex-canon`

  `drizzle/migrations/0014_seed_scu_cast.sql` is generated from `scu-cast.ts`. Any DB change needs a new migration. Applied migrations are never edited.
- **TL#n:** `codex/codex.base.html` line 1182, `TL.EV[n]`. The index is 0-based, in the order the file has now.
- **BL:id / BL.E:** the bloodlines page data on the same line (`BL.N` entries and `BL.E` edges).
- **DEATH:** `codex/codex.base.html` lines 1537–1539 (`DEATH_EVENT`, `RETURN_EVENT`, `ALLOW`).
- **BONDS:** `src/generated/codex-canon.json` `bonds`, generated from the Codex. Edit the base, then re-export.

---

## 1. Characters

### Ethan Thorne
1. **[C] Bloodline** (CAST): "Zaan's line (mother), Khalid's line (father)" → "Wind is his own. Zaan's line through his maternal side; the Zaan and Khalid blood is hosted by Elizah, not by Ethan's body." Source: `Ethan_Thorne_The_Gale_Warden.pdf`, `SCU_Every_Character.pdf`.
2. **[N] Titles** (CAST title): "Gale Warden" → "Gale Warden; Wind Guardian (never rules); Sky Guardian". Source: `Ethan_Thorne_The_Gale_Warden.pdf`.
3. **[N] Family** (CAST abilities/desc or new relations): add these facts. Source: `Ethan_Thorne_The_Gale_Warden.pdf`.
   - His father is a police officer (RAB) from Bangladesh who outranked Agnus.
   - An unnamed elder brother tormented him.
   - His maternal grandfather, a great tactician, knew Arashi.
   - Eldrich's childhood ritual made the alter-ego persona the host of the blood.
4. **[C] BL:ethan**: "Ethan and Elizah, one person. Zaan on his mother's side, Khalid on his father's" → describe Elizah as the host of the Zaan and Khalid blood (same source as item 1).

### Elizah
5. **[N] Desc** (CAST): add these facts. Source: `Elizah_The_Omen.pdf`.
   - In S4 he walks to Khalid knowing he will die. Before going, he gives Damian and Valeria Khalid's secrets: his personas, his clone bodies and how to end him. His death opens the way for Valeria.
   - At the Redline 1 ending, Damian puts his soul into Ethan's dead body.
   - In BW2, Grace's Judgement rules him an anomaly and removes him. He does not resist, and Ethan recreates him.
   - Soul rules: Ethan can recreate him from zero; if Ethan dies, Elizah survives only in a host body.

### Zayn Hayes
6. **[N] Bloodline** (CAST): "El-Mansur (elder son of Agnus)" → "El-Mansur (elder son of Altan "Agnus" El-Mansur); elder brother of David". Source: `Zayn_Hayes_The_Duskblade.pdf`.
7. **[N] Desc** (CAST): add these facts. Source: `Zayn_Hayes_The_Duskblade.pdf`.
   - He tells David he is his brother near the end of S1.
   - He leads the Sentinels with Xinea after Ethan's S1 fall.
   - In S2 he kills Agnus and ends his puppeted mother and sister.
   - In S5 his lightning revives Weston ("Welcome back, Velocity Beast").

### Xinea (Nyxia)
8. **[N] Title** (CAST): "Nyxia" → "Nyxia; later Nyxia Prime". Source: `Xinea_Nyxia_The_Balance_Host.pdf`.
9. **[C] BL:xinea** d: "Healing and fire." → Aether Dominion. Her S1 fire and healing were Aether leaks. Source: `Xinea_Nyxia_The_Balance_Host.pdf`.
10. **[N] Desc** (CAST): add these facts. Source: `Xinea_Nyxia_The_Balance_Host.pdf`.
    - Destroying Asetra in S3 costs her her power.
    - In S5, Grace's Judgement Reversal restores it.
    - After S5 and before Redline, she gives up her power, using Ayaan's tech and an Aether siphon stone.
    - Arashi refused the Nullborn order to kill her as a child.

### Valeria
11. **[N] Desc** (CAST): add these facts. Source: `Valeria_Ravenblade.pdf`.
    - Underworld killers call her "Anna".
    - She entrusts Kara Yazgı to Saya at the end of the Sentinels series, before the Mateo fight. She can still borrow it.
    - She is invited to Redline and never joins.
    - She builds the Obsidians at the end of Redline 2.

### Nilanjona
12. **[C] Bloodline** (CAST): "Nezha (Vethara)" → "The Nezha (water clan)". "Vethara" is a retired name, replaced by the Nezha. Source: `SCU_Every_Character.pdf` (Retired names), `Nilanjona_The_Water_Guardian.pdf`.
13. **[N] Title** (CAST): "Velonda" → "Velonda; Water Guardian (Aqua Guardian)". Nickname "Nila". Source: `Nilanjona_The_Water_Guardian.pdf`.
14. **[N] Abilities** (CAST): add Cryokinesis as Water Guardian. This adds a Glacial Armor leaf to the codex `Cryokinesis` group, which has only Frost Dominion, White Silence and Icebound Construct. Source: `Nilanjona_The_Water_Guardian.pdf`.
15. **[N] Desc**: add these facts. Source: `Nilanjona_The_Water_Guardian.pdf`.
    - Her home is Saidpur.
    - Her mother Aleya is the previous Water Guardian; her grandmother is Saery.
    - She defeats her stepmother in S2.
    - She accepts the guardianship in S4.
    - She returns with ice in S5.

### Grace
16. **[N] Abilities** (CAST): add the Golden Court rules and Judgement Reversal. Codex groups have neither. Source: `Grace_Athenas_Judgement.pdf`.
    - Golden Court: nobody inside can use abilities, Grace included. A proven charge strips abilities for a period. A wrong charge punishes Grace.
    - Judgement Reversal: in S5 it returns Nyxia's Aether and costs Grace her full Judgement.
17. **[N] Desc**: add the BW2 events. Isaac voids her first. The first Judgement bearer's spirit and Soa's spirit restore her. She rescues Tedmond and restores Ethan at no cost to herself. Source: `Grace_Athenas_Judgement.pdf`.

### Weston Hale
18. **[N] Title** (CAST): "" → "Velocity Beast". Source: `SCU_Every_Character.pdf`, `SCU_Chronicle_v1.8.pdf`.
19. **[N] Abilities** (CAST): add these. Source: `SCU_Every_Character.pdf`, `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
    - His white lightning also lets him time run.
    - Dimensional running comes later through Ayaan's tech, and each use ages him.
    - Ayaan's panther-type nano suit lets him survive his own output.
20. **[C] BL:weston** d: "Sacrifices himself to bring back the original Ethan" → "Revived by Zayn's lightning in S5; no sacrifice; has his own standalone story before Between Worlds". Source: `SCU_Chronicle_v1.8.pdf` (rulings 6, 17), `SCU_Every_Character.pdf`.

### Damian Brown
21. **[C] Title** (CAST): "Arcane Tactician" → "The Card Mage". "Arcane Tactician" appears in no source. Source: `Damian_Brown_The_Card_Mage.pdf`.
22. **[N] Abilities** (CAST): "Strategy and Aldercrest spellcasting." → add these. Source: `Damian_Brown_The_Card_Mage.pdf`.
    - Magic through cards: preserved Aldercrest abilities, stored by his father's ritual.
    - The King card holds a copy of Eldrich's hybrid ability.
    - Domains, including "Black Box".
    - Pact summoning of the legends.

### Rowan Colloway
23. **[C] BL:rowan** d: "Defeats Silas, and helps bring down Arthur" → "Defeats Silas; beats Arthur alone in S4 Ep 11, where the Blue Flame awakens". Source: `Rowan_Colloway_The_Red_Saint.pdf`.

### Ayaan Siddique
24. **[N] Title** (CAST): "" → "Echogrim (formerly 'the man in the chair')". Source: `Ayaan_Siddique_Echogrim.pdf`.
25. **[N] Desc**: add these facts. Source: `Ayaan_Siddique_Echogrim.pdf`.
    - He is Redline's commanding lead with Samuel.
    - After S5 he upgrades Alt David's world tech.
    - He builds Weston's suit and the tech behind Weston's dimensional running.

### Samuel Sterling
26. **[N] Desc**: add these facts. Source: `Samuel_Sterling_Ghost-01.pdf`.
    - His punch on the way out of DEW gives Stitch his nose scar.
    - His leak starts DEW's exposure, and the Storm Rebellion follows.
    - He is Redline's commanding lead and is absent in Redline 2.
    - After Corvani's death he ends 11 leaders and officers tied to the seven families.

### Derek Miles
27. **[N] Desc**: add these facts. Source: `Derek_Miles_Vanguard.pdf`.
    - He is shot at the mall bringing back Grace's ring and is taken by DEW.
    - Nullborn spies hid Anthony's essence in his chip.
    - His chip stays active until S3.
    - He is back as a hero in S5.
    - In Redline he is acting commander and later replaces Ghost as a Redline leader.

### David (Dawood)
28. **[C] BL:david** d: "Learned too late that Zayn is his brother" → "Learns Zayn is his elder brother near the end of S1, and retires with Maliha on Zayn's advice". Source: `SCU_Chronicle_v1.8.pdf` (ruling 30), `Zayn_Hayes_The_Duskblade.pdf`.

### Maliha
29. **[N] Desc**: add these facts. Source: `SCU_Every_Character.pdf`.
    - Arzuna captures her in S2.
    - She stands beside Alt David in S4.
    - Arzuna ends her with the Lament Bite in S5.
    - The old line "Maliha betrays and kills Yoshiko" is retired.

### Nur
30. **[C] Bloodline** (CAST): "Demon Clan" → "Demon by birth (Mephisto deal)". Source: `SCU_Every_Character.pdf`.
31. **[N] Desc**: add these facts. Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`.
    - He leads the next-generation demon-realm arc before Between Worlds. Its name is open, and it is not "Sentinels 2".
    - He refuses to believe Ethan is dead.

### Agnus El-Mansur
32. **[C] Story name / BL:agnus**: in-story name is Altan "Agnus" El-Mansur; "Agnus" is the real-name column. The app uses "Agnus El-Mansur" (CAST) and "Altan El-Mansur" (DB). Add "Altan" in CAST; keep the other spellings as aliases in `ALIAS_MAP`. Source: `Agnus_The_Dread_Walker.pdf`, `characters_2_updated.txt`.
33. **[N] Abilities** (CAST): add these. Source: `Agnus_The_Dread_Walker.pdf`.
    - "Gladiokinesis" as the name of his blades of ordered authority.
    - Sovereign Shield and Internal Command, which are missing from the codex `Qahr al-Wujud` leaves.
34. **[N] Desc**: add these facts. Source: `Agnus_The_Dread_Walker.pdf`.
    - Born in the 1970s (est.).
    - In public he is a police officer, junior to Ethan's father.
    - He is one of the second-demon-war four (~1990–2004). With Silas he kills the Prince of Demons and breaks Diablo.
    - Zayn kills him in S2. Damian summons him back in BW2.

### Tedmond Duskmoor
35. **[C] Title** (CAST): "Dragon Slayer" → "The Dragon Hunter". "Dragon Slayer" is Silas's title. Source: `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.
36. **[N] Desc**: add these facts. Source: `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.
    - Fate: alive in the void until Grace rescues him in BW2.
    - He fought Diablo only once, in 1508–1512.
    - Khalid's blood mark fails on him, because of the Duskmoor spirit genes.
    - His children are Silas and Mara.
37. **[C] BL:tedmond** d: "Diablo fled from him on presence alone" → "Fought Diablo once, in the first demon war (1508–1512), and made him retreat". Source: `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.

### Silas Duskmoor
38. **[C] BL:silas** d: "Falls to Rowan in a final duel" → "Beaten by Rowan, then killed by Arthur near the end of S3". Source: `Silas_Duskmoor_Seraph_of_the_Ash.pdf`.
39. **[N] Desc**: add these facts. Source: `Silas_Duskmoor_Seraph_of_the_Ash.pdf`.
    - He is Mara's brother.
    - He hunts Pristine in 1517–1520.
    - He is half of the second-demon-war duo with Agnus.
    - He is summoned in BW2.

### Eldrich Aldercrest
40. **[N] Title** (CAST): "" → "The Warden". BL:eldrich t "Graveyard keeper" → "The Warden". Source: `Eldrich_Aldercrest_The_Silent_Warden.pdf`.
41. **[N] Desc**: add these facts. Source: `Eldrich_Aldercrest_The_Silent_Warden.pdf`.
    - Born 1494, son of Steven.
    - Khalid curses him half-demonic right after 1516.
    - He leads the second-demon-war team.
    - He performs Ethan's childhood ritual.
    - He mentors Damian.
    - Khalid kills him at the graves in S3.

### Dorian Cross
42. **[N] Title** (CAST): "" → "The Red Lightning". Source: `Dorian_Cross_The_Red_Lightning.pdf`.

### Zaan al-Murad
43. **[N] Title** (CAST): "The Cursed Prodigy" → "The Cursed Prodigy; the First Sentinel". Source: `Zaan_The_First_Sentinel.pdf`.
44. **[N] Desc**: add these facts. Source: `Zaan_The_First_Sentinel.pdf`.
    - He is the original, instinctive Sanguine Shift user.
    - He was sealed in Nytheris's forest.
    - He finds and teaches the amnesiac Ethan in S3.
    - He dies with Shina in S4.

### Khalid (Kelvan)
45. **[C] Bloodline** (CAST): "Demon (through a Mephisto contract)" → "The Zaan and Khalid line; demonic through the Maphistoe pact at 14 (Mephisto and Maphistoe are one entity)". Source: `Khalid_Kelvan.pdf`.
46. **[N] Abilities** (CAST): add these. Source: `Khalid_Kelvan.pdf`.
    - Curses through blood, which fail on Duskmoors.
    - Personas that can each make a strong clone of themselves.
    - He was weakened for centuries by Dorian's red lightning.
    - He staged the loss of his own right arm (Robin, 11 Dec).

### Asetra
47. **[N] Title** (CAST): "Formerly Jessy" → "The Sealed Balance (human name Jessy)". Add: her soul occupied Shina's body, and her destruction in S3 frees Shina. Source: `Asetra_The_Sealed_Balance.pdf`.

### Isaac Ezekiel
48. **[C] Title** (CAST, BL:isaac t, TL#101 title): "Leader of The Unwritten" / "The Unwritten" → drop. The name was "only a suggestion and was never confirmed". Source: `Isaac_Ezekiel_Between_Worlds.pdf`.
49. **[C] BL:isaac** d: "Killed twice by Tedmond" → "Killed once by Tedmond". Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`, `SCU_Chronicle_v1.8.pdf`, `Isaac_Ezekiel_Between_Worlds.pdf`.
50. **[N] Bloodline/desc** (CAST): "None (human)" → "Human, of Thessavar; mother a witch; witches raised and taught him after her death". Add his scar from the bullet that killed Mira and the mask he is never unmasked from. Source: `Isaac_Ezekiel_Between_Worlds.pdf`.

### Alistair Quinn
51. **[C] Title** (CAST): "The Joker" → "The Smiling Man". Add "formerly Alistair Graye". Source: `Alistair_Quinn_The_Smiling_Man.pdf`, `SCU_Every_Character.pdf`.

### Aeric Valenheart
52. **[N] Title** (CAST): "" → "The Cursesmith". Source: `Aeric_Valenheart_The_Cursesmith.pdf`.
53. **[N] Desc**: add these facts. Source: `Aeric_Valenheart_The_Cursesmith.pdf`.
    - He falls into the pocket dimension in 1354 and stays there twice.
    - He is one of the second-demon-war four.
    - Anna found and guarded Kara Yazgı.
    - He leaves the pocket dimension with Corvani at the S1 finale.
    - Alt David assassinates him at the end of S4.

### Freya
54. **[C] Title** (CAST): "Queen of Destruction" → "The Dragon Mother". Source: `Freya_The_Dragon_Mother.pdf`.
55. **[N] Desc**: add these facts. Source: `Freya_The_Dragon_Mother.pdf`.
    - A higher dragon who can birth special dragons.
    - Gabriel's wife.
    - Mother of Arthur (hatched 1692) and of Pristine (born 1498, by Khalid).
    - Killed by Khalid after 1692.

### Gabriel / Arthur / Pristine
56. **[N] Gabriel desc** (CAST "Dragon."): add these facts. Source: `Freya_The_Dragon_Mother.pdf`, `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.
    - Freya's husband.
    - Spread the 1468 rumor that he ended Tedmond.
    - Threw baby Pristine from a mountain.
    - Abandoned Freya after 1692.
57. **[C] BL:arthur** d: "Nearly killed Zayn; it took Rowan, Damian and Valeria together to end him" → "Rowan beats him alone in S4 Ep 11; Zayn and Arthur never fight". Source: `Rowan_Colloway_The_Red_Saint.pdf`, `Zayn_Hayes_The_Duskblade.pdf`.
58. **[N] Pristine**: birth year is 1498. Source: `Freya_The_Dragon_Mother.pdf`, `Khalid_Kelvan.pdf`.

### Niharo
59. **[C] Bloodline** (CAST): "Vethara prophecy child" → "The Nezha prophecy's all-element vessel" ("Vethara" is retired). Source: `Nilanjona_The_Water_Guardian.pdf`, `SCU_Every_Character.pdf`.
60. **[N] Abilities** (CAST): add "Fire and flame, awakened at ten; the flaming monkey-king mask". Add the S2 fact: he leads the New Sentinels under another name. Source: `Niharo_The_Hell_Walker.pdf`.

### Norman
61. **[C] Title** (CAST, BL:norman): "The Paleborn" → "The Paleborne". Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`, `Eldrich_Aldercrest_The_Silent_Warden.pdf`.
62. **[N] Desc**: add these facts. Source: `SCU_Every_Character.pdf`, `Dorian_Cross_The_Red_Lightning.pdf`.
    - Cursed ~1515 in a solo fight; absent from the 1516 battle.
    - His infected army causes the mall outbreak before S1.
    - Executed by Zayn in S2.

### Kael Agharri
63. **[C] Bloodline** (CAST): "Vethara, Agharri fire clan" → drop "Vethara" (retired name). Source: `SCU_Every_Character.pdf`.

### Stitch
64. **[N] Title** (CAST): "" → "Major General". Source: `SCU_Every_Character.pdf`, `characters_2_updated.txt` (death chart).

### Marcello Corvani
65. **[N] Desc**: add these facts. Source: `Marcello_Corvani_The_Whale.pdf`.
    - Born ~1970 (est.); raised by Stitch.
    - He loses an eye to Alt David in the pocket dimension in 2005.
    - He leaves with Aeric at the S1 finale.
    - He directs Redline.
    - He is killed mid-Redline 2 by the third seven-families leader, whom he had spared.
66. **[N] Corvani's son** (CAST): "A primary-school boy" → "His adopted son, a primary-school boy". Source: `Marcello_Corvani_The_Whale.pdf`.

### Kensho Arashi and the Kurohana
67. **[N] Arashi desc**: add these facts. Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`.
    - Born 1979.
    - As a Nullborn leader he refused to kill child Xinea and left the order.
    - Killed in a Bloodline arc by Sloth (see Deaths).
68. **[N] Sloth** (CAST "Not recorded"): "Kills Arashi from behind; killed by Yoshiko and Kazumi". Source: `SCU_Every_Character.pdf`.
69. **[N] Pride**: add "Killed by his son Mashiho". **Arashi's wife**: add "Paralysed; granted death by her daughters". Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`.
70. **[N] Kaizen, Isagi** (CAST "Not recorded yet"): "Pride's sons; hunt Mashiho, learn the truth, turn hero, join the Obsidians". Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`.

### Al-Ahd and the 15th century
71. **[C] Piedro** (CAST): "A beggar turned renegade who stole Anna's sword and was corrupted by it. Killed by Khalid." → "The beggar who stole Anna's sword; Issabela spares him, he reforms, they marry and hide the sword; Khalid beheads him at her grave (~1511)". Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`, `SCU_Chronicle_v1.8.pdf`, `Khalid_Kelvan.pdf`.
72. **[N] Issabela**: add "Spares Piedro, marries him, retires; dies ~1511 at seventy". Source: same three files.
73. **[N] Anna**: add these facts. Source: `Valeria_Ravenblade.pdf`, `Khalid_Kelvan.pdf`.
    - Guardian of Kara Yazgı: she found it; she did not forge it.
    - Killed by Khalid ~1460, crucified to open the seal, without the sword.
74. **[N] Ramiz**: add "Dies in Rome to a Borgia spear (~1455–58), passing Khalid the pendant". Source: `Khalid_Kelvan.pdf`. ("Ramiz" is the canon spelling, Robin, 11 Dec.)
75. **[N] Francisco (Nasab ibn Khalil)**: add "A triple agent for the Nullborn and the Borgia; beheaded by the Hidden Ones (~1455)". Source: `Khalid_Kelvan.pdf`.
76. **[C] Mehnaz, Abdul**: "Did not survive its collapse" → "Killed by Khalid as Kelvan". Source: `SCU_Every_Character.pdf`, `SCU_Chronicle_v1.8.pdf`.
77. **[N] Steven Aldercrest**: add "Killed by Khalid in the ~1515 ambush". Source: `Dorian_Cross_The_Red_Lightning.pdf`, `Eldrich_Aldercrest_The_Silent_Warden.pdf`.
78. **[C] Mizan, Raijan** (CAST "A young villager who admired Zaan"): "Villagers who came with spears and killed Shina and Grandma Ayesha; killed by Zaan". Source: `Zaan_The_First_Sentinel.pdf`, `SCU_Every_Character.pdf`.
79. **[N] Raisa**: add "Dies in the broken revival ritual (1454/55)". **Hisam**: add "Later killed by Khalid". **Shina**: add "Dies with Zaan in S4". Source: `Zaan_The_First_Sentinel.pdf`, `SCU_Every_Character.pdf`.

### Demons
80. **[C] Diablo title** (CAST, BL:diablo): "Demon King" → "Right Hand of the Devil". Desc "Led the Diablo Wars" → "Invades in the first demon war (1508–1512); scarred and drained in the second". Source: `Agnus_The_Dread_Walker.pdf`, `Dorian_Cross_The_Red_Lightning.pdf`, `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`, `SCU_Every_Character.pdf`.
81. **[C] Malachar** (CAST, BL:malachar, BONDS Diablo–Malachar): "Right Hand of the Devil" is canon for Diablo. The source marks Malachar as unconfirmed ("Robin to decide whether Malachar exists"). Drop the title, or mark the whole entry as unconfirmed. Source: `SCU_Every_Character.pdf`.
82. **[N] Mephisto**: add "Also called Maphistoe (one entity)". Source: `Khalid_Kelvan.pdf`, `SCU_Every_Character.pdf`.

### Alternate universe and DEW
83. **[C] "Lucen Vale"** (CAST name; also `0012` seed uses "lucan vale") → "Lucan Vale". Desc: "Alt Weston's clone; fights Weston and Zayn in S2". Source: `SCU_Chronicle_v1.8.pdf` (ruling 35), `Zayn_Hayes_The_Duskblade.pdf`.
84. **[N] Alt Xinea** (CAST "The alternate Xinea."): "Prime Nyxia of Earth Prime; took Asetra's test, didn't use her power when attacked, and died". Source: `Xinea_Nyxia_The_Balance_Host.pdf`.
85. **[N] Alt Zayn**: add "Manipulated into fighting that universe's Ethan; died; 'If it exists, I will find it…'". Source: `Zayn_Hayes_The_Duskblade.pdf`.
86. **[N] Alt David**: add these facts. Source: `SCU_Every_Character.pdf`, `Aeric_Valenheart_The_Cursesmith.pdf`.
    - Took Corvani's eye (2005).
    - Killed Stitch (end of S2 / start of S3) and Aeric (end of S4).
    - Stopped Arashi.
    - Held Alt Weston prisoner.
87. **[C] "The Sky Guardian"** (CAST row: "Destroyed in Season 5 by the integrated Ethan and Elizah", group villains): no 10 or 11 Dec source has a Sky Guardian being destroyed. Sky Guardian is the upper guardianship Ethan takes after Isaac ("one of the two upper guardianships, with Nature"). The S5 guardian Ethan beats is the Wind Guardian, defeated and not destroyed. Remove the row or rewrite it as the guardianship. Source: `Ethan_Thorne_The_Gale_Warden.pdf`, `SCU_Every_Character.pdf`. The old claim comes only from the retired death chart in `characters_2_updated.txt`.

### Mateo Cruz
88. **[N] Desc** (CAST): add these facts. Source: `SCU_Every_Character.pdf`, `SCU_Chronicle_v1.8.pdf`.
    - Formerly "Javed".
    - The serum fused with his cancer cells; he ages and can die of old age.
    - His full ability is a secret, kept on purpose.
    - Almost three years as a mercenary, then the masked Isaac hires him.

### Divine Beasts, Redline and others
89. **[N] Orion** (CAST "Not recorded yet"): "Taken from a circus at 16 by Corvani (early 2000s); his ECAP task force is stranded in another realm in 2005; with Aariz, the bridge between realms in Divine Beasts". Source: `Marcello_Corvani_The_Whale.pdf`, `SCU_Every_Character.pdf`.
90. **[N] Azwain, Azwar, The Beast King, Graye, Saya (Divine Beasts), Maya** (all "Not recorded yet"): fill from `SCU_Every_Character.pdf` Part 6:
    - Azwain is the beast-realm prince and a main protagonist; Azwar is a main protagonist.
    - The Beast King is Azwain's father; he secretly worked with the dragons and was killed by Aariz.
    - Graye is not Alistair.
    - Saya and Maya are Divine Beasts twins, and this Saya is not the Redline Saya.
91. **[C] Evan Grant** group: "others" → "redline" (Redline core team). Source: `SCU_Every_Character.pdf`.
92. **[N] Snake-clan beasts** (Kaelor, Velmora, Ophirion, Sethan, Viresh, Sulhan, Ravek): the source labels them "developed in chat, 31 Oct, not confirmed". The app shows them as plain cast. Mark them unconfirmed. Source: `SCU_Every_Character.pdf`.

---

## 2. Timeline (`codex/codex.base.html`, `TL`)

93. **[C] TL#1** "The Nullborn already exists" (Ancient era) and **TL#13** "1417 first documented activity" → "1417: the Nullborn is founded by Al-Ahd and a second, secret clan". Source: `SCU_Chronicle_v1.8.pdf`. The Chronicle overrides the Canon Report, which says the founder "lived centuries earlier".
94. **[N] New event, 1354**: Aeric falls into the pocket dimension after forging Kara Yazgı. Source: `Aeric_Valenheart_The_Cursesmith.pdf`. See contradiction A.
95. **[C] TL#18** "1448–1455 The first great demon war: Diablo retreats from Tedmond… Malachar withdraws" → remove. The first demon war is 1508–1512, and Tedmond fought Diablo only then. Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`, `SCU_Chronicle_v1.8.pdf`, `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.
96. **[C] TL#20** "Raisa later builds a time-based revival method, then stops" → "Raisa dies in the broken revival ritual (1454/55)". Source: `Zaan_The_First_Sentinel.pdf`, `SCU_Chronicle_v1.8.pdf`.
97. **[N] TL#21 (1455)**: add these events. Source: `Khalid_Kelvan.pdf`, `SCU_Chronicle_v1.8.pdf`.
    - Nasab is beheaded by the Hidden Ones.
    - Ayesha is framed.
    - Khalid makes the Maphistoe pact at 14.
98. **[N] TL#24 (1461)**: add these details. Source: `Khalid_Kelvan.pdf`.
    - Abdul and Mehnaz die.
    - Anna is crucified to open the seal; this is her death without Kara Yazgı.
    - Khalid stages the loss of his right arm.
    - Jessy (Asetra) is freed.
99. **[N] New event, 1461 onward**: Issabela's "Shadows of Honor": Anthony, the Borgia puppet, the Hidden Ones and Anna's sword. She spares Piedro; they marry, hide the sword, and she retires. Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
100. **[N] TL#25 (1465)**: add "the Duskmoors' secret war; Tedmond kills the dragon grandfather". **TL#27 (1468)**: add "out of pride, Gabriel spreads the rumor". Source: `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`.
101. **[C] TL#31** "1496–1498" → "1498 (Khalid's seduction ~1497)". Source: `Freya_The_Dragon_Mother.pdf`, `SCU_Chronicle_v1.8.pdf` (ruling 37).
102. **[C] TL#32** "1508–1515 The second great demon war… face the demons as teenagers" → "1508–1512: the first demon war". Source: `Dorian_Cross_The_Red_Lightning.pdf`, `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`, `SCU_Chronicle_v1.8.pdf`.
    - Diablo invades.
    - The Aldercrests and Arashi's ancestors' non-powered clan are massacred, and no El-Mansur comes.
    - Tedmond arrives uninvited, fights Diablo, and invites Dorian and Norman to hunt dragons. Both refuse.
    - On the boys' ages, see contradiction F.
103. **[C] TL#33** "1511–1515 Soa Aldercrest's tragedy" → "1512–1515". Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`, `Dorian_Cross_The_Red_Lightning.pdf`.
104. **[N] TL#34** "1511 Issabela dies" → "~1511". Add: Khalid beheads Piedro at her grave in front of their grandson. Source: `Khalid_Kelvan.pdf`, `SCU_Every_Character.pdf`.
105. **[C] TL#37** "1516 The great battle… Norman tears into Khalid's shoulder and is cursed…" → split it into two events. Source: `Dorian_Cross_The_Red_Lightning.pdf`, `Eldrich_Aldercrest_The_Silent_Warden.pdf`, `SCU_Every_Character.pdf`.
    - **~1515:** Khalid ambushes Dorian's group and kills Steven Aldercrest. Norman fights him alone and is cursed into a vampire.
    - **1516:** Dorian and Eldrich face Khalid; Norman is absent. Dorian loses his arm shielding Eldrich, scars Khalid for good, and dies. Khalid then curses Eldrich half-demonic.
106. **[C] TL#39** "Eldrich later turns half-demonic and vanishes" → "Cursed in 1516; vanishes after the Norman arc (1517–1520), declared dead". Add: Silas hunts Pristine. Source: `Eldrich_Aldercrest_The_Silent_Warden.pdf` (ruling 1), `Silas_Duskmoor_Seraph_of_the_Ash.pdf`.
107. **[C] TL#40, #41** "After 1516" → "After 1512". Add these facts. Source: `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`, `Isaac_Ezekiel_Between_Worlds.pdf`, `SCU_Chronicle_v1.8.pdf`.
    - Khalid's blood mark fails on Tedmond.
    - Tedmond vanishes willingly after the Nezha's warning.
108. **[N] TL#44 (1692)**: add "Khalid kills Freya" (d:1, Freya). Source: `Freya_The_Dragon_Mother.pdf`.
109. **[C] TL#45** "Sent by the Vethara" → "Sent to kill the child Niharo" ("Vethara" is retired). Source: `Niharo_The_Hell_Walker.pdf`, `SCU_Every_Character.pdf`.
110. **[C] TL#48** "Agnus between 1940 and 1960; Stitch and Victor between 1950 and 1965" → these estimates. Source: `SCU_Chronicle_v1.8.pdf`, `Agnus_The_Dread_Walker.pdf`, `Marcello_Corvani_The_Whale.pdf`.
    - Stitch and Victor ~1945 (est.).
    - Corvani ~1970 (est.).
    - Agnus 1970s (est.).
    - Kensho Arashi 1979.
111. **[C] TL#50** "About 1972 HWKS is founded" → "~1965–70 (est.); Sean Stone founds it at 43; it ends with Maverick #1's death". Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Every_Character.pdf`.
112. **[N] TL#53** "Mira dies: attackers come for Isaac" → "The seven families, who come after HWKS, fire a bullet meant for Isaac". Source: `Isaac_Ezekiel_Between_Worlds.pdf`.
113. **[C] TL#55** "It is later revealed that he was tortured and killed" (Maverick #2) → the status is "Vanished". Source: `SCU_Every_Character.pdf`.
114. **[C] TL#56** "1990s Corvani finds Orion in a circus" → "Early 2000s". Source: `SCU_Chronicle_v1.8.pdf`, `Marcello_Corvani_The_Whale.pdf`.
115. **[N] New event, ~1990–2004: the second demon war.** Source: `Agnus_The_Dread_Walker.pdf`, `Eldrich_Aldercrest_The_Silent_Warden.pdf`, `Aeric_Valenheart_The_Cursesmith.pdf`, `SCU_Chronicle_v1.8.pdf`.
    - The team of four is Eldrich, Agnus, Silas and Aeric.
    - Agnus and Silas kill the Prince of Demons.
    - Aeric's cursed weapon drains Diablo.
    - The team breaks up, and Aeric falls back into the pocket dimension.
    - Khalid later absorbs the weapon's power.
116. **[N] New event, early 2000s / before 2005.** Source: `Xinea_Nyxia_The_Balance_Host.pdf`, `Marcello_Corvani_The_Whale.pdf`.
    - Arashi refuses the Nullborn order to kill child Xinea and leaves.
    - Corvani's Nullborn hunt forces Arashi out.
    - Corvani takes in Yoshiko.
117. **[N] TL#58 (2005)**: add these events. Source: `Marcello_Corvani_The_Whale.pdf`, `Aeric_Valenheart_The_Cursesmith.pdf`.
    - Corvani enters the pocket dimension, meets Aeric, and loses an eye to Alt David.
    - Zaan fights Khalid there.
    - Yoshiko's mission is left as a message.
118. **[C] TL#60** "About 2019–2021 Ethan grows up with the wind" conflicts with "Ethan, Zayn and Xinea born ~2002–04 (est.); early 20s in S1". Re-date this event as Ethan's childhood (class 5), or drop the year. Source: `SCU_Chronicle_v1.8.pdf`.
119. **[C] TL#61** "Modern era: Mateo comes back" → move it to the Redline era. Ethan praises Mateo after he saves Paloma, after the Sentinels era. Source: `Ethan_Thorne_The_Gale_Warden.pdf` (Redline 1), `SCU_Every_Character.pdf`.
120. **[N] New event, before S1: the mall outbreak.** Source: `SCU_Chronicle_v1.8.pdf`, `Grace_Athenas_Judgement.pdf`, `Derek_Miles_Vanguard.pdf`.
    - Norman's infected army causes it.
    - Arzuna "dies".
    - Derek is shot, taken by DEW and chipped, with Anthony's essence.
121. **[N] New event, S1 finale: the ocean.** Source: `SCU_Chronicle_v1.8.pdf`, `Elizah_The_Omen.pdf`.
    - Elizah, in the clone body, throws Ethan into the ocean.
    - He frees Derek from "Project Vanguard X".
    - Corvani and Aeric surface, and the whale saves Ethan.
122. **[N] New event, S1**: David learns Zayn is his brother and retires with Maliha. Zayn and Xinea lead after Ethan's fall. Source: `Zayn_Hayes_The_Duskblade.pdf`, `Xinea_Nyxia_The_Balance_Host.pdf` (ruling 3).
123. **[C] TL#68** "Zayn and David's brotherhood is revealed too late" (S2) → the reveal is in S1 (see item 122). Source: `SCU_Chronicle_v1.8.pdf` (ruling 30).
124. **[N] New event, S2: Zayn kills Agnus** and ends his puppeted mother and sister. Agnus's message says Dorian was a Nullborn spy; its throne line is misdirection. Source: `Agnus_The_Dread_Walker.pdf`, `Zayn_Hayes_The_Duskblade.pdf`.
125. **[N] New S2 events**: Source: `SCU_Chronicle_v1.8.pdf`, `Samuel_Sterling_Ghost-01.pdf`.
    - Samuel's leak and the Storm Rebellion expose DEW.
    - Weston and Zayn fight Lucan Vale ("I was the lightning…").
    - Niharo's New Sentinels ambush Zayn.
    - The Saya vs Valeria fight reveals Yoshiko.
    - Nilanjona's Water Guardian arc.
126. **[C] TL#71** "Season 2: Stitch falls" → "End of S2 / start of S3". Add: Vanguard is still chipped and sides with Stitch. Source: `SCU_Chronicle_v1.8.pdf`, `Derek_Miles_Vanguard.pdf`.
127. **[C] TL#73** "Ethan and Elizah clash in philosophy. Ethan defeats Elizah by rejecting his blood power" → retired. Source: `SCU_Chronicle_v1.8.pdf` (rulings 29, 44), `Ethan_Thorne_The_Gale_Warden.pdf` (ruling 1).
    - Replace it with "The forest", S3. Zaan finds the amnesiac Ethan and his people teach him wind. Ethan and Elizah face off ("Your opponent is you"), Xinea sees the "dead" Ethan, and Zaan stops them both.
    - Aariz vs Elizah stays, as a standalone fight.
128. **[C] TL#75** "Killed by Elizah after losing control following Norman's death" → Elizah kills Pristine deliberately, with Damian's help, as part of his plan. Dying, she calls Khalid "father" in Turkish. Source: `Elizah_The_Omen.pdf`, `Damian_Brown_The_Card_Mage.pdf`.
129. **[C] TL#82** "Season 4: Eldrich dies at the graves" → Season 3, before Silas's fight. Asetra's purge weakens him and Khalid finishes him. Move it before TL#76. Source: `Eldrich_Aldercrest_The_Silent_Warden.pdf`, `SCU_Chronicle_v1.8.pdf` (rulings 5, 51).
130. **[C] TL#78** "Season 3: Zaan finds peace" → Season 4, after Khalid's death; Zaan and Shina pass away together. Move it after TL#83. Source: `Zaan_The_First_Sentinel.pdf`, `SCU_Chronicle_v1.8.pdf` (rulings 19, 40).
131. **[N] TL#79 (Asetra destroyed)**: add "frees Shina; costs Nyxia her power". Source: `Asetra_The_Sealed_Balance.pdf`, `Xinea_Nyxia_The_Balance_Host.pdf`.
132. **[C] TL#80** "Season 4: Corvani and Aeric return from the pocket dimension" → they return at the S1 finale. In S4 the forbidden knowledge they brought back comes out. Source: `Marcello_Corvani_The_Whale.pdf` (ruling 2), `Aeric_Valenheart_The_Cursesmith.pdf`.
133. **[N] TL#84 (Arthur)**: add "Rowan's Duskmoor Blue Flame awakens (S4 Ep 11)". Source: `Rowan_Colloway_The_Red_Saint.pdf`, `SCU_Chronicle_v1.8.pdf` (ruling 10).
134. **[N] New S4 event**: the Covenant leader is revealed as Alt David, with Maliha beside him. Source: `SCU_Chronicle_v1.8.pdf`.
135. **[C] TL#86** "Season 5: Arashi is killed by the Covenant leader, allied with Pride" → a Bloodline arc. Having killed four siblings, Arashi is stopped by Alt David and killed from behind by Sloth while Kazumi watches. Source: `SCU_Chronicle_v1.8.pdf` (ruling 31), `SCU_Every_Character.pdf`.
136. **[C] TL#87** "Season 5: the Kurohana are slaughtered" → the same Bloodline arc. Source: `SCU_Chronicle_v1.8.pdf`.
    - Yoshiko and Kazumi learn they are twins.
    - The sisters kill Sloth and grant their paralysed mother death.
    - Mashiho kills Pride and inherits Kara curse-binding.
137. **[C] TL#89** "Season 5: Ethan accepts Elizah… Together they destroy the Sky Guardian" → remove. The merge is S4 ("Ethan chooses to tame blood and wind, and Elizah returns inside him"). In S5 Ethan beats the Wind Guardian (TL#92). No Sky Guardian dies. Source: `Ethan_Thorne_The_Gale_Warden.pdf`, `SCU_Chronicle_v1.8.pdf`.
138. **[N] New S5 events**: Source: `Zayn_Hayes_The_Duskblade.pdf`, `Grace_Athenas_Judgement.pdf`.
    - Weston takes a city-level blast and Zayn's lightning revives him ("Welcome back, Velocity Beast").
    - Grace's Judgement Reversal restores Nyxia.
139. **[N] New event, after S5 / before Redline**: Xinea gives up her power. Source: `Xinea_Nyxia_The_Balance_Host.pdf` (ruling 2).
140. **[C] TL#94** "Redline: the Obsidians in the dark" → "Redline 2 (end)". Valeria forms the Obsidians after Corvani's death, with Yoshiko, Kazumi and Saya, then Kaizen and Isagi. Source: `Valeria_Ravenblade.pdf`, `SCU_Chronicle_v1.8.pdf`.
141. **[N] TL#97 (Ethan dies)**: add these details. Source: `Ethan_Thorne_The_Gale_Warden.pdf`, `Damian_Brown_The_Card_Mage.pdf`.
    - Weakened by a suppression serum, he refuses to kill the father, who delivers the blow.
    - Xinea holds him first.
    - Damian puts Elizah's soul into his body.
142. **[N] New event, Redline 2**: Corvani is killed by the third seven-families leader. Source: `Marcello_Corvani_The_Whale.pdf`.
143. **[C] TL#99** "Weston's trip to the past causes an incursion" → "An incursion war erupts; who triggers it isn't fixed". Several characters can cause time running. Source: `Isaac_Ezekiel_Between_Worlds.pdf`, `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
144. **[C] TL#101** title "The Unwritten" → retitle, because the name is unconfirmed (item 48). Source: `Isaac_Ezekiel_Between_Worlds.pdf`.
145. **[C] TL#107** "Weston brings Ethan back: Weston sacrifices himself…" (d:1) → replace with "Grace's Judgement restores Ethan". Source: `SCU_Chronicle_v1.8.pdf` (ruling 13), `Grace_Athenas_Judgement.pdf`.
    - Back from the void with Tedmond and Xinea, Grace rules Elizah an anomaly and removes him from Ethan's body.
    - No death on this event.
146. **[C] TL#108** "his inner Elizah turns one eye blood red" → Elizah was removed first and is recreated after Isaac's end. Drop the clause. Keep "every clan unites except the witches", which `Nilanjona_The_Water_Guardian.pdf` confirms. Source: `Ethan_Thorne_The_Gale_Warden.pdf`, `Grace_Athenas_Judgement.pdf`.
147. **[C] ERAS early** intro "The demon wars, Dorian's last stand…" → "The first demon war, Dorian's last stand…". Add the second demon war to the **c20** intro. Source: `SCU_Chronicle_v1.8.pdf` (rulings 24, 53).

## 3. Deaths (`DEATH_EVENT`, `RETURN_EVENT`, `ALLOW`, the `d` flags and `BL.E`)

148. **[N] Agnus**: killed by Zayn in S2. Add an event and `DEATH_EVENT["Agnus El-Mansur"]`. Source: `Agnus_The_Dread_Walker.pdf`.
149. **[N] Freya**: killed by Khalid after 1692. Source: `Freya_The_Dragon_Mother.pdf`.
150. **[N] Corvani**: killed mid-Redline 2. Source: `Marcello_Corvani_The_Whale.pdf`.
151. **[N] Raisa (1454/55), Shina (S4), Steven Aldercrest (~1515), Piedro (~1511), Sloth (Bloodline arc)**: add death mappings. Sources as in items 77, 79 and 135–136.
152. **[C] Zaan al-Murad**: "Zaan finds peace" moves to S4 (item 130).
153. **[C] Eldrich Aldercrest**: "Eldrich dies at the graves" moves to S3 (item 129).
154. **[C] Kensho Arashi, Pride**: these move to the Bloodline arc. Arashi is killed by Sloth, not by "the Covenant leader" (items 135–136).
155. **[C] Weston**: remove the death flag on TL#107. Weston is alive. Source: `SCU_Chronicle_v1.8.pdf`.
156. **[C] RETURN_EVENT** `{"Ethan Thorne":"Weston brings Ethan back"}` → the Grace's Judgement event (item 145). Update `ALLOW` the same way.
157. **[C] Sky Guardian**: remove the S5 death on TL#89 (item 137).
158. **[C] BL.E edges** (bloodlines page) and **BONDS** (`codex-canon.json`), for the four edges below. Source: `Rowan_Colloway_The_Red_Saint.pdf`, `Zayn_Hayes_The_Duskblade.pdf`, `Agnus_The_Dread_Walker.pdf`, `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
    - Arthur: `rowan/damian/valeria–arthur "Ended him together"` and BONDS `Damian–Arthur "Ended him together"` → Rowan alone. Damian only helps first; Valeria isn't in the fight.
    - Zayn–Arthur: `arthur–zayn "Nearly killed him"` → remove. They never fight.
    - Tedmond–Isaac: `tedmond–isaac "Killed him twice"` (also in BONDS) → "Killed him once; voided by him".
    - Zayn–Agnus: `zayn–agnus "Defeated his father"` (also in BONDS) → "Killed his father".
159. **[C] ALLOW["The legends return"]** lists Agnus, Silas, Eldrich, Arthur, Khalid, Aeric and Niharo. Tedmond's status is disputed between the sources; see contradiction B.

## 4. Series catalogue (`drizzle/migrations/0011`, Codex `SER0`; a new migration is needed)

160. **[N] Series backbone**: Source: `SCU_Chronicle_v1.8.pdf`, `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
     - The order is: Sentinels S1–S5 → Bloodline 1 (after S2) → Redline → Nur's demon-realm arc (name open; not "Sentinels 2"; no Sentinels 3) → Between Worlds 1 → the Bloodline arc → Between Worlds 2.
     - Divine Beast runs alongside.
     - Between Worlds and the Nur arc are missing from `series`/`SER0`.
     - The Codex era "between" calls it "Isaac's arc in the Sentinels series".
161. **[C] Redline seed**: "underground racing… Orion…; prior to and concurrent with early Sentinels" → set after the Sentinels era. It is Corvani's black-ops team, led by Samuel and Ayaan. Orion is stranded in another realm from 2005. Source: `Marcello_Corvani_The_Whale.pdf`, `Xinea_Nyxia_The_Balance_Host.pdf`.
162. **[C] Bloodline seed** timeline note "380 BC to late medieval era (1417)" → Bloodline 1 shows HWKS, Niharo's origin, Zaan and Khalid, Dorian/Eldrich/Norman and Asetra's betrayal, so it runs into the 20th century. Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`.
163. **[C] Standalone Epics seed**: "1904 Hayrabad" is wrong; Zaan was born in 1428, and his tragedy is 1454/55. Also "Alister" → "Alistair". Source: `SCU_Detailed_Canon_Report_10_Dec_2026.pdf`, `Zaan_The_First_Sentinel.pdf`.

## 5. Other DB seed rows (`drizzle/migrations/0012`, `0006`, `0011`; fix in a new migration)

164. **[C] 0012** Kensho Arashi: "slain at the start of Season 5" → killed by Sloth in a Bloodline arc. Title "Seraph Patriarch…" → "Blind Blade". "Seraph" is Silas's title. Source: `SCU_Chronicle_v1.8.pdf`.
165. **[C] 0012** Yoshiko Arashi title: "Seraph of the Ash" → none. That is Silas's title. Source: `SCU_Every_Character.pdf`, `Silas_Duskmoor_Seraph_of_the_Ash.pdf`.
166. **[C] 0012** series roster: Arthur "Alive" and Zaan "Alive" → Arthur is killed by Rowan (S4 Ep 11), and Zaan dies with Shina in S4. Source: `SCU_Every_Character.pdf`.
167. **[C] 0006** membership `('Rahim Al-Ahd','Al-Ahd')` → Rahim Ibn Suleiman is Raisa's husband, not Al-Ahd ("not Ramij and not Rahim"). Source: `SCU_Every_Character.pdf`, `SCU_Chronicle_v1.8.pdf` (ruling 18).
168. **[C] 0011 alias** `'the forgotten ones' → 'hidden ones'` → these are separate groups. The Forgotten Ones (Dirham, Abbas) took Zaan in; Zaan later built and named the Hidden Ones. Source: `Zaan_The_First_Sentinel.pdf`.

## 6. Characters in the sources but missing from the app

169. **[N]** These are named in `SCU_Every_Character.pdf` or the 11 Dec files and are not in CAST. Proposed, unconfirmed and non-canon names are left out.
     - **Mateo's story:** Ernesto Cruz, Rosario, Tomás Herrera, Lucía, Ricardo Salcedo, Señor Ibarra, Quiroga (warehouse coworker), Doña Inés, Valdés (the bread woman), Iker, Dr Fabián Montero, Paloma.
     - **Nilanjona's family:** Aleya, Saery, her stepmother, "the man from the mountain".
     - **Mythic figures:** the Judgement bearer (Asetra's partner), the Architect, the Prince of Demons.
     - **Others:** Windy, Tareq, the Ringmaster, the Stalker (Project Voren); Niharo's parents and mute sister; Agnus's wife and daughter; Damian's father; Grace's brother; Ethan's father and elder brother.

---

## 7. Source checks

- **SCU_Chronicle_v1.8.pdf and For_Timelines_and_all.pdf are duplicates.** They have identical bytes (MD5 `835ffe5f71941e3b5e075ff2649412d1`), 11 pages each.
- **SCU_Characters_Full_Profiles_Part_2.pdf** is an extract of Part 2 of `SCU_Every_Character.pdf`, about 99.9% the same text. It has no unique facts.
- **mateo_cruz_episodes.txt is the unpatched text.**
  - Eps 12–15 still name the coworker "Valdés", and Ep 14 still says "fourteen months".
  - The Canon Report (10 Dec) says the fix is not applied.
  - The Chronicle (10 Dec) says Ep 14 was patched.
  - Canon is five months, and the coworker is Quiroga.
  - This changes the episode text, not the app.

## 8. Contradictions between the sources

These are resolved by the stated precedence where possible; owner rulings are needed where marked.

- **A. Aeric's era.**
  - `Aeric_Valenheart_The_Cursesmith.pdf` (11 Dec): falls in 1354.
  - Chronicle v1.8 (ruling 25) and Every Character (10 Dec): "1354 dropped", forged "before ~1460".
  - 11 Dec wins, and the app's 1290–1310 birth fits it.
- **B. Tedmond in the BW2 summons.**
  - `Damian_Brown_The_Card_Mage.pdf` and `Agnus_The_Dread_Walker.pdf`: "Confirmed: Agnus, Silas, Tedmond, Eldrich, Arthur".
  - `Tedmond_Duskmoor_The_Dragon_Hunter.pdf` and `Silas_Duskmoor_Seraph_of_the_Ash.pdf`: the summoning fails on Tedmond because he isn't dead.
  - `Isaac_Ezekiel_Between_Worlds.pdf` leaves him out.
  - All are 11 Dec. **Needs an owner ruling.**
- **C. Rowan's earth.**
  - `Tedmond_Duskmoor_The_Dragon_Hunter.pdf`: "Rowan carries his earth legacy".
  - `Rowan_Colloway_The_Red_Saint.pdf`: "No other Duskmoor has ever had" earth.
  - Both are 11 Dec. **Needs an owner ruling.**
- **D. Zaan's team in S3.**
  - `Rowan_Colloway_The_Red_Saint.pdf`: "already among the new Sentinels and acting on his own".
  - `Zaan_The_First_Sentinel.pdf` and Chronicle (ruling 43): "on no team".
- **E. Isaac's upbringing.**
  - Canon Report (10 Dec): "raised by witches" is retired; witches only taught him after his mother's death.
  - `Isaac_Ezekiel_Between_Worlds.pdf` and `Nilanjona_The_Water_Guardian.pdf` (11 Dec): "witches raised and taught him" / "Isaac was raised by witches".
- **F. Ages in the first demon war.**
  - Chronicle (rulings 59, 66) and Every Character (10 Dec): "young Dorian", "not child", "as a young man" (15–19).
  - The Dorian, Eldrich, Tedmond and Silas files (11 Dec): "kids", "three boys", "a scared child".
- **G. The S3 Ethan vs Elizah clash.**
  - Chronicle (10 Dec): retired.
  - `Ethan_Thorne_The_Gale_Warden.pdf` (11 Dec): the forest face-off is canon; only the mindscape is retired.
  - 11 Dec wins.
- **H. The Nullborn's founding.**
  - Canon Report: the Al-Ahd founder "lived centuries earlier".
  - Chronicle: founded in 1417.
  - The Chronicle states that it wins.
- **I. Mateo's ability.**
  - `SCU_Every_Character.pdf`: "a secret, kept on purpose".
  - `characters_2_updated.txt` and the app: "Regeneration (Cancer + Ichor)".
- **J. The death chart in `characters_2_updated.txt` conflicts with every dated file.** It has:
  - Zaan and Khalid dying in S3.
  - Eldrich killed by Asetra.
  - Silas killed by Rowan.
  - Arthur killed by Rowan, Damian and Ravenblade.
  - "Kurahana" executed by Yoshiko in S4.
  - Yoshiko killed by Maliha in S5.
  - Arashi killed by the Covenant leader in S5.
  - The Sky Guardian destroyed.

  The 10 and 11 Dec PDFs explicitly retire these. Its chart also keeps "Demon King", "Leader of The Unwritten", "Vethara", "The Paleborn", and Xinea as "Healing and Fire".
- **Smaller internal notes in the 11 Dec files:**
  - Freya: 1494 vs 1465, and "1997" read as ~1497.
  - Niharo: burned at age 7 vs 10; born "normal" vs autistic-like.
  - Samuel's DEW-exit timing.
  - Rowan "Colloway" vs "Duskmoor" (one written episode).
  - David "Zaman" vs El-Mansur.
  - Zaan "al-Murad" vs "ibn Adil".

---

**Count: 169 numbered changes, 78 contradictions and 91 new facts.** The 5 item groups in Sections 7–8 are not counted.
