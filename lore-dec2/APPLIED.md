# 12–16 Dec 2026 lore update: what was applied

Robin's decisions: **H1** keep the ruling (Tedmond is not summoned in Between Worlds 2, because he isn't dead). **H2–H24**: use the change list's suggestion; where an item has no clear suggestion, the current app value is kept.

Where it lives: cast in `src/lib/scu-cast.ts` and Codex `CAST`; Chronicle in Codex `TL.EV`, `DEATH_EVENT` and `ALLOW`; organisations in Codex `ORGS0` (which now takes an optional description); series in `src/lib/series.ts` and Codex `SER0`; merge aliases in `adminLoreSync` `CHARACTER_ALIAS_MAP`; the database in `drizzle/migrations/0019_lore_update_16_dec.sql`. The Codex was rebuilt and the canon re-exported; `baselineAt` is unchanged.

## Applied

| Section | Applied | Notes |
|---|---|---|
| A. Names and new characters | A1–A18, A19–A21, A29–A31 | Placeholder cards are renamed (H16): Pride → **Takamori**, Greed → **Kanemori**, Lust → **Shigure**, Sloth → **Zenji**, Envy → **Kuzuha**, Gluttony → **Ine**, Arashi's wife → **Amane**, The Judgement bearer → **Balam**, Maverick #3 → **Idris**, Corvani's wife → **Nerina**, Corvani's son → **Tito**. The combined family cards are split: "Agnus's wife and daughter" becomes **Wajda**, plus a new **Tayma**; "Niharo's parents and sister" becomes **Edric**, plus new **Liora** and **Wren**. Each old name stays a merge alias. A17 (Kessler) is confirmed, with the "not Russian" line. New cards: **Ansel**, **Elara Maddox**, **Julian Maddox**, **Ayo**, **Asim**, **Malice**, **Elith**. The cast is now 170 (was 160). |
| B. Existing characters | All 90 change items | Applied as written, except where an H decision held one back (see Skipped). The real names of Derek, Dorian and Eldrich are blanked (H17); "Rifat", "John" and "Liam" stay merge aliases. Agnus: "about 500 years" replaces the 1970s birth, and the police job is kept (H24). The second demon war is dated "20th century" (H23). |
| C. Chronicle | C1–C4, C6–C46 | C34 is merged into "Nur is born", as C34 itself suggests. 18 new events in all. "Arashi's tragedy" moves to "Early 2000s" (H13). Aeric's assassin stays Alt David (H10). Aeric is removed from the possible summons (H2). "Every clan unites except the witches" is removed (H3). The hospital episode (C39) is placed just before Season 3 and dated "Before the Season 3 Aariz fight" (H18). |
| D. Abilities | D3–D7, D11, D13–D15, D18, D20, D22–D25, D27–D30 | Written into the character text. No new ability groups were added. D2, D8, D10, D12, D17, D21 and D26 were already in the app. |
| E. Deaths | E1–E11, E14–E23, E26, E30, E31; E33 through C22/C23; the Isaac note | 28 new `DEATH_EVENT` entries. `ALLOW` gains Balam (in two Between Worlds 2 events) and Iqaris (in "Nur is born"). The continuity check is clean. |
| F. Orgs and series | F1, F2, F4–F14, F16 | The series is renamed **To the Darkness** in every style, the Codex and the database. Corvani's team has no name (H15): the org is renamed "Corvani's team" and its "Redline Team" alias is dropped. "Forgotten Ones" is no longer an alias of the Hidden Ones and is now its own org. New orgs: **The Unwritten**, **The seven families**, **The Thread**. HWKS, ECAP, DEW, the Covenant, the Hidden Ones and the Nullborn get the new descriptions. The atlas pocket-dimension text is fixed (F16). |
| G. Dossiers | All 35 entries (37 characters) | Written to `entities.stats.dossier.all` by 0019: `story`, `status`, `codename`, and `organizations` for Valeria. Only empty keys are filled, and nothing is written where `stats` is locked. No stat numbers. Source tags were removed from the text. H-flagged lines were left out ("Darling", Isaac's quotes). |

Migration 0019 is idempotent and merge-safe. It was tested on a scratch Postgres 16: run twice, the result is identical; locked fields are untouched; nothing is deleted. It renames placeholder cards unless the name is locked or already taken. It replaces a description only while it still holds the previous canon text; otherwise the new text becomes a lore note once. Status changes only for the 28 new deaths. The seeded text that the new canon contradicts is fixed while it is still untouched: the HWKS "1960s-70s" founding, Corvani's team description, the three series texts, and the dossier organisation name.

## Skipped or kept as is

- **H1:** Tedmond is not added to the Between Worlds 2 summons; the ruling stays.
- **H4:** No clear suggestion, so the Season 3 forest face-off ("Your opponent is you") is kept. The philosophical trigger inside the Aariz fight is added (C20, B4). D1 (Ethan fighting Elizah to save Aariz) is not added, because it conflicts with CH12's "both are Ethan".
- **H5:** The old man is not identified with the Beast King, and there is no card for him (A23). C43 mentions him unnamed. The realm of the Beast King's death is not restated.
- **H6:** "Darkling"/"Darling" is not used anywhere new; the app had neither word.
- **H7:** "The Hidden Ones are born" (1455–1470) is kept unchanged. C3 does say the assassins are already active in 1455.
- **H8:** "Working alongside Rahim" is left out of Francisco.
- **H9:** "Aethmos is Thessavar's ruin" is not added.
- **H11:** Arzuna's beast instincts from Aariz's blood are not added (B29, part of D16).
- **H12:** Shigure, Kanemori, Kuzuha and Ine keep their current (alive) status.
- **H14:** Bloodline 2 is not added as a series row or season; only the Between Worlds note says it is its own series.
- **H19:** "Hana" alone is used; "Yoshida" is not.
- **H20, H21, H22:** Not used.
- **D1** (see H4), **D9** (prose from the date story), **D16** (H11) and **D19** (no card for the old man).
- **A22–A28, A32** (the wolf, Colonel Biscuit, Tunde, Amara, Leo, the bullies, Mr Haldane): minor, and the list says to add them only if wanted.
- **E12, E13, E24, E25, E27–E29** (Hisam, Hassan, Alt Zayn, Alt Xinea, Ernesto, Rosario, Tomás): no Chronicle event to tie a death to. E32: no card for the old man.
- **F3** (H14) and **F15** (Nur's team has no org name).
- `public/lore-export/entities.json` (the old bundled export) is not regenerated, so it still holds older text such as HWKS "1960s-70s".
