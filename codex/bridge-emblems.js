/* SCU Codex: Live Domain Expansion (8) & Magic Casting (17) Emblems.
 * Replaces matching generic icons across ALL Codex views (Power tab, cards, search,
 * tree, compare, dossier) while preserving EVERY old emblem in the Ability Maker.
 * Respects manual admin emblem overrides: picking any of these 25 renders that exact
 * seal; picking any old native emblem falls straight back to Codex's original renderer.
 * Never sets CSS transform on inner SVG children and never uses data-sty. */
(function () {
  "use strict";

  var MOTS = {
    /* ---- Domain Expansion (8) ---- */
    domcyan:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="36" stroke-opacity=".55" stroke-dasharray="4 3"/>' +
      '<circle cx="50" cy="50" r="28" stroke-opacity=".75"/>' +
      '<polygon points="50,22 70,30 78,50 70,70 50,78 30,70 22,50 30,30" stroke-opacity=".65" stroke-width="1.6"/>' +
      '<polygon points="50,27 71,63 29,63" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<polygon points="50,73 29,37 71,37" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<circle cx="50" cy="11" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="89" cy="50" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="89" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="11" cy="50" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="4" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    domlotus:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-opacity=".8"/>' +
      '<circle cx="50" cy="50" r="38" stroke-opacity=".35" stroke-dasharray="2 3"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" fill="var(--c1)" fill-opacity=".2"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(45 50 50)" fill="var(--c2)" fill-opacity=".14"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(90 50 50)" fill="var(--c1)" fill-opacity=".2"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(135 50 50)" fill="var(--c2)" fill-opacity=".14"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(180 50 50)" fill="var(--c1)" fill-opacity=".2"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(225 50 50)" fill="var(--c2)" fill-opacity=".14"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(270 50 50)" fill="var(--c1)" fill-opacity=".2"/>' +
      '<path d="M50 50C38 34 39 18 50 10C61 18 62 34 50 50Z" transform="rotate(315 50 50)" fill="var(--c2)" fill-opacity=".14"/>' +
      '<circle cx="50" cy="50" r="6" fill="var(--c2)" fill-opacity=".9" stroke="none"/>' +
      '<circle cx="50" cy="50" r="2.6" fill="#fff" stroke="none"/>' +
      "</g>",
    dompolarity:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="35"/>' +
      '<circle cx="50" cy="50" r="29" stroke-opacity=".55"/>' +
      '<path d="M50 5L54 15H46ZM95 50L85 54V46ZM50 95L46 85H54ZM5 50L15 46V54Z" fill="var(--c2)" stroke="none"/>' +
      '<polygon points="50,24 56,36 69,31 64,44 76,50 64,56 69,69 56,64 50,76 44,64 31,69 36,56 24,50 36,44 31,31 44,36" stroke="var(--c2)" stroke-width="1.5" fill="var(--c1)" fill-opacity=".18"/>' +
      '<circle cx="50" cy="15" r="7" fill="#05070d" stroke="var(--c2)" stroke-width="1.6"/>' +
      '<path d="M50 8A7 7 0 0 1 50 22A3.5 3.5 0 0 1 50 15A3.5 3.5 0 0 0 50 8Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="85" cy="50" r="7" fill="#05070d" stroke="var(--c2)" stroke-width="1.6"/>' +
      '<path d="M85 43A7 7 0 0 1 85 57A3.5 3.5 0 0 1 85 50A3.5 3.5 0 0 0 85 43Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="85" r="7" fill="#05070d" stroke="var(--c2)" stroke-width="1.6"/>' +
      '<path d="M50 78A7 7 0 0 1 50 92A3.5 3.5 0 0 1 50 85A3.5 3.5 0 0 0 50 78Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="15" cy="50" r="7" fill="#05070d" stroke="var(--c2)" stroke-width="1.6"/>' +
      '<path d="M15 43A7 7 0 0 1 15 57A3.5 3.5 0 0 1 15 50A3.5 3.5 0 0 0 15 43Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="50" r="14" fill="#05070d" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<path d="M50 36A14 14 0 0 1 50 64A7 7 0 0 1 50 50A7 7 0 0 0 50 36Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="43" r="2.2" fill="#05070d" stroke="none"/>' +
      '<circle cx="50" cy="57" r="2.2" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    domflame:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="36" stroke-dasharray="6 4" stroke-opacity=".8"/>' +
      '<polygon points="50,18 79,68 21,68" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<polygon points="50,82 21,32 79,32" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<path d="M50 33C57 43 62 49 62 57A12 12 0 1 1 38 57C38 49 42 44 45 39C46 44 48 45 50 43C50 39 50 36 50 33Z" fill="var(--c1)" fill-opacity=".42" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<path d="M50 47C53 52 55 55 55 58A5 5 0 0 1 45 58C45 55 47 51 50 47Z" fill="#ffe8cc" stroke="none" opacity=".9"/>' +
      "</g>",
    domaqua:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="36" stroke-opacity=".55" stroke-dasharray="3 3"/>' +
      '<polygon points="50,14 82,70 18,70" stroke="var(--c2)" stroke-width="2.4"/>' +
      '<polygon points="50,86 18,30 82,30" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="18" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="50" r="10" stroke="var(--c1)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="4.5" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    domblackbox:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-dasharray="14 6" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="35" stroke="var(--c2)" stroke-dasharray="8 8" stroke-opacity=".75"/>' +
      '<polygon points="50,17 79,34 79,66 50,83 21,66 21,34" fill="#05070d" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<path d="M50 50V83M50 50L79 34M50 50L21 34" stroke="var(--c2)" stroke-width="2"/>' +
      '<polygon points="50,36 64,50 50,64 36,50" fill="var(--c2)" fill-opacity=".32" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="50" r="3.2" fill="#e0f2fe" stroke="none"/>' +
      "</g>",
    domeldrich:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M50 8A42 42 0 0 1 50 92" stroke="var(--c1)" stroke-width="2.8"/>' +
      '<path d="M50 92A42 42 0 0 1 50 8" stroke="var(--c2)" stroke-width="2.8"/>' +
      '<circle cx="50" cy="50" r="35" stroke-dasharray="4 4" stroke="var(--c2)" stroke-opacity=".6"/>' +
      '<polygon points="50,18 78,66 22,66" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<polygon points="50,82 22,34 78,34" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<path d="M60 31A21 21 0 1 0 60 69A15 15 0 1 1 60 31Z" fill="var(--c2)" fill-opacity=".88" stroke="none"/>' +
      '<circle cx="48" cy="50" r="3.5" fill="var(--c1)" stroke="none"/>' +
      "</g>",
    domshrine:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="36" stroke-dasharray="3 6.4" stroke-width="3.2" stroke="var(--c2)"/>' +
      '<path d="M22 36Q50 28 78 36" stroke="var(--c2)" stroke-width="4.2"/>' +
      '<path d="M27 47H73" stroke="var(--c1)" stroke-width="3.2"/>' +
      '<path d="M35 35V73M65 35V73" stroke="var(--c2)" stroke-width="3.8"/>' +
      '<circle cx="50" cy="60" r="6" fill="var(--c1)" fill-opacity=".35" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="60" r="2.2" fill="#fffbeb" stroke="none"/>' +
      "</g>",

    /* ---- Magic Casting · Gothic & Occult (8) ---- */
    csteye:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke-width="2.8"/>' +
      '<circle cx="50" cy="50" r="33" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="37.5" stroke-dasharray="3 4" stroke-width="3.2" stroke="var(--c1)" stroke-opacity=".8"/>' +
      '<path d="M31 17Q50 5 69 17Q50 29 31 17Z" fill="#05070d" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<circle cx="50" cy="17" r="4.2" fill="var(--c1)" stroke="var(--c2)" stroke-width="1"/>' +
      '<circle cx="50" cy="17" r="1.8" fill="#05070d" stroke="none"/>' +
      '<circle cx="50" cy="40" r="9.5" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="37" cy="62" r="9.5" stroke="var(--c1)" stroke-width="2"/>' +
      '<circle cx="63" cy="62" r="9.5" stroke="var(--c1)" stroke-width="2"/>' +
      '<path d="M45 55H55M50 50V60" stroke="var(--c2)" stroke-width="2"/>' +
      "</g>",
    csteldritch:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
      '<polygon points="50,5 58,24 80,18 73,39 95,50 73,61 80,82 58,76 50,95 42,76 20,82 27,61 5,50 27,39 20,18 42,24" fill="#05070d" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<circle cx="50" cy="50" r="29" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="22" stroke="var(--c1)" stroke-dasharray="3 4" stroke-width="2.2"/>' +
      '<path d="M50 22L57 40L76 42L60 54L66 73L50 61L34 73L40 54L24 42L43 40Z" stroke="var(--c1)" stroke-width="1.6" fill="var(--c1)" fill-opacity=".18"/>' +
      '<circle cx="50" cy="50" r="12" fill="var(--c1)" stroke="none"/>' +
      '<ellipse cx="50" cy="50" rx="3.4" ry="8" fill="#05070d" stroke="none"/>' +
      '<circle cx="50" cy="50" r="1.6" fill="#fff" stroke="none"/>' +
      "</g>",
    cstmagenta:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.8"/>' +
      '<circle cx="50" cy="50" r="36.5" stroke="var(--c2)" stroke-dasharray="3.2 3.2" stroke-width="2.2" stroke-opacity=".85"/>' +
      '<polygon points="50,14 81,68 19,68" stroke="var(--c2)" stroke-width="2.4" fill="var(--c1)" fill-opacity=".12"/>' +
      '<polygon points="50,86 19,32 81,32" stroke="var(--c1)" stroke-width="2.4" fill="var(--c1)" fill-opacity=".08"/>' +
      '<circle cx="50" cy="50" r="15" stroke="var(--c2)" stroke-width="1.7"/>' +
      '<circle cx="50" cy="50" r="8" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="3.2" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="14" r="3" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="81" cy="68" r="3" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="19" cy="68" r="3" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="86" r="3" fill="var(--c1)" stroke="none"/>' +
      '<circle cx="19" cy="32" r="3" fill="var(--c1)" stroke="none"/>' +
      '<circle cx="81" cy="32" r="3" fill="var(--c1)" stroke="none"/>' +
      "</g>",
    cstviolet:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.8"/>' +
      '<circle cx="50" cy="50" r="34" stroke="var(--c2)" stroke-opacity=".7"/>' +
      '<polygon points="50,14 68,78 16,38 84,38 32,78" stroke="var(--c2)" stroke-width="2.2" fill="var(--c1)" fill-opacity=".14"/>' +
      '<circle cx="50" cy="50" r="14" stroke="var(--c1)" stroke-width="1.8"/>' +
      '<polygon points="50,38 56,57 40,46 60,46 44,57" stroke="var(--c2)" stroke-width="1.4"/>' +
      '<circle cx="50" cy="14" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="84" cy="38" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="68" cy="78" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="32" cy="78" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="16" cy="38" r="5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      "</g>",
    cstclock:
      '<g fill="none" stroke="var(--c1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="35" stroke="var(--c2)" stroke-dasharray="2.5 3.2" stroke-width="1.8"/>' +
      '<circle cx="50" cy="50" r="24" stroke="var(--c1)" stroke-dasharray="7 4" stroke-width="1.8"/>' +
      '<circle cx="50" cy="17" r="6" fill="#05070d" stroke="var(--c1)" stroke-width="1.8"/>' +
      '<circle cx="79" cy="67" r="6" fill="#05070d" stroke="var(--c1)" stroke-width="1.8"/>' +
      '<circle cx="21" cy="67" r="6" fill="#05070d" stroke="var(--c1)" stroke-width="1.8"/>' +
      '<path d="M50 23V40M50 60V77M27 50H40M60 50H73" stroke="var(--c2)" stroke-width="1.5"/>' +
      '<circle cx="50" cy="50" r="10" fill="var(--c2)" fill-opacity=".22" stroke="var(--c1)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="3.5" fill="#fff" stroke="none"/>' +
      "</g>",
    cstdragon:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="35" stroke="var(--c1)" stroke-width="3.2"/>' +
      '<circle cx="50" cy="50" r="27" stroke="var(--c2)" stroke-dasharray="4 3" stroke-width="2"/>' +
      '<path d="M50 5L57 18H43ZM95 50L82 57V43ZM50 95L43 82H57ZM5 50L18 43V57Z" fill="var(--c1)" stroke="none"/>' +
      '<path d="M82 18L76 30L70 24ZM82 82L70 76L76 70ZM18 82L24 70L30 76ZM18 18L30 24L24 30Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="50" r="19" fill="#05070d" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<path d="M46 33C60 36 65 51 49 67C55 57 39 51 46 33Z" fill="var(--c1)" stroke="var(--c2)" stroke-width="1.6"/>' +
      "</g>",
    cstdualhex:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="38" stroke="var(--c1)" stroke-width="2.6"/>' +
      '<polygon points="50,13 82,69 18,69" stroke="var(--c2)" stroke-width="2.4"/>' +
      '<polygon points="50,87 18,31 82,31" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="13" r="6.5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="82" cy="69" r="6.5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="18" cy="69" r="6.5" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="14" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="8" fill="var(--c1)" fill-opacity=".28" stroke="var(--c2)" stroke-width="1.6"/>' +
      "</g>",
    cstblood:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-dasharray="6 3.5" stroke-width="3.6"/>' +
      '<circle cx="50" cy="50" r="34" stroke="var(--c2)" stroke-width="2.1"/>' +
      '<polygon points="50,83 68,21 17,60 83,60 32,21" stroke="var(--c2)" stroke-width="2.4" fill="var(--c1)" fill-opacity=".14"/>' +
      '<path d="M50 7V15M44 92H56M46 86H54" stroke="var(--c2)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="4" fill="var(--c2)" stroke="none"/>' +
      "</g>",

    /* ---- Magic Casting · Elemental & Arcane (9) ---- */
    cstcelestial:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="34" stroke="var(--c2)" stroke-dasharray="2.5 3.5" stroke-width="1.8"/>' +
      '<polygon points="50,20 59,40 80,42 64,56 69,77 50,66 31,77 36,56 20,42 41,40" stroke="var(--c2)" stroke-width="2" fill="var(--c1)" fill-opacity=".12"/>' +
      '<circle cx="72" cy="26" r="7.5" fill="var(--c2)" stroke="#05070d" stroke-width="1.4"/>' +
      '<path d="M31 62A10 10 0 1 0 38 78A7.5 7.5 0 1 1 31 62Z" fill="var(--c1)" stroke="none"/>' +
      "</g>",
    cstchaos:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-dasharray="2 8" stroke-width="3" stroke-opacity=".8"/>' +
      '<circle cx="50" cy="50" r="11" stroke="var(--c2)" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="4.5" fill="var(--c2)" stroke="none"/>' +
      '<path d="M50 39V13M41 23L50 13L59 23" stroke="var(--c2)" stroke-width="3.2"/>' +
      '<path d="M60 56L82 70M71 74L82 70L80 58" stroke="var(--c2)" stroke-width="3.2"/>' +
      '<path d="M40 56L18 70M29 74L18 70L20 58" stroke="var(--c2)" stroke-width="3.2"/>' +
      '<circle cx="50" cy="22" r="13" stroke="var(--c1)" stroke-width="1.8" stroke-opacity=".85"/>' +
      '<circle cx="73" cy="64" r="13" stroke="var(--c1)" stroke-width="1.8" stroke-opacity=".85"/>' +
      '<circle cx="27" cy="64" r="13" stroke="var(--c1)" stroke-width="1.8" stroke-opacity=".85"/>' +
      "</g>",
    cstceltic:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="40" stroke="var(--c1)" stroke-width="2.6"/>' +
      '<path d="M50 12C73 27 73 56 50 70C27 56 27 27 50 12Z" stroke="var(--c2)" stroke-width="2.8"/>' +
      '<path d="M18 68C36 46 64 46 82 68C64 88 36 88 18 68Z" stroke="var(--c1)" stroke-width="2.8"/>' +
      '<path d="M50 12C30 34 32 62 54 78" stroke="var(--c2)" stroke-width="2" stroke-opacity=".85"/>' +
      '<path d="M50 12C70 34 68 62 46 78" stroke="var(--c2)" stroke-width="2" stroke-opacity=".85"/>' +
      '<circle cx="50" cy="50" r="5" fill="#fffbeb" stroke="none"/>' +
      "</g>",
    cstsolar:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="3.2"/>' +
      '<circle cx="50" cy="50" r="36" stroke="var(--c2)" stroke-dasharray="3 4" stroke-width="1.8"/>' +
      '<polygon points="50,15 82,72 18,72" stroke="var(--c2)" stroke-width="3.2" fill="var(--c1)" fill-opacity=".14"/>' +
      '<circle cx="50" cy="54" r="11" stroke="var(--c2)" stroke-width="2.6"/>' +
      '<circle cx="50" cy="18" r="4" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="80" cy="70" r="4" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="20" cy="70" r="4" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    cstcircuit:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.6"/>' +
      '<circle cx="50" cy="50" r="34" stroke="var(--c2)" stroke-opacity=".6"/>' +
      '<polygon points="50,17 78,34 78,66 50,83 22,66 22,34" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<path d="M50 17V39M78 34L60 44M78 66L60 56M50 83V61M22 66L40 56M22 34L40 44" stroke="var(--c1)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="17" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="78" cy="34" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="78" cy="66" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="83" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="22" cy="66" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="22" cy="34" r="4.5" fill="#05070d" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="50" r="11" fill="var(--c1)" fill-opacity=".28" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<circle cx="50" cy="50" r="4" fill="#faf5ff" stroke="none"/>' +
      "</g>",
    cstemerald:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="3.2"/>' +
      '<circle cx="50" cy="50" r="35" stroke="var(--c2)" stroke-dasharray="3 3" stroke-width="1.8"/>' +
      '<polygon points="50,16 80,68 20,68" stroke="var(--c1)" stroke-width="2.2"/>' +
      '<polygon points="50,84 20,32 80,32" stroke="var(--c2)" stroke-width="2.2"/>' +
      '<path d="M46 34A16 16 0 1 1 46 66A12 12 0 1 0 46 34Z" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    cstrose:
      '<g fill="none" stroke="var(--c1)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<path d="M50 8L78 78L22 38L78 38L22 78Z" stroke="var(--c2)" stroke-width="1.5"/>' +
      '<path d="M8 50L78 22L38 78L38 22L78 78Z" stroke="var(--c1)" stroke-width="1.5"/>' +
      '<path d="M29 14L86 50L29 86L50 8L71 86L14 50L71 14L50 92Z" stroke="var(--c2)" stroke-width="1" stroke-opacity=".7"/>' +
      '<circle cx="50" cy="50" r="9" fill="#05070d" stroke="var(--c2)" stroke-width="2"/>' +
      '<circle cx="50" cy="50" r="3" fill="var(--c2)" stroke="none"/>' +
      "</g>",
    csthoneycomb:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.8"/>' +
      '<circle cx="50" cy="50" r="36" stroke="var(--c2)" stroke-dasharray="4 3" stroke-width="2"/>' +
      '<polygon points="50,18 78,34 78,66 50,82 22,66 22,34" stroke="var(--c2)" stroke-width="2.4"/>' +
      '<polygon points="50,29 68,39 68,61 50,71 32,61 32,39" stroke="var(--c1)" stroke-width="1.6"/>' +
      '<polygon points="50,39 60,44 60,56 50,61 40,56 40,44" fill="var(--c2)" fill-opacity=".34" stroke="var(--c2)" stroke-width="1.8"/>' +
      '<circle cx="50" cy="50" r="3" fill="#ecfeff" stroke="none"/>' +
      "</g>",
    cstyinyang:
      '<g fill="none" stroke="var(--c1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="50" cy="50" r="42" stroke="var(--c1)" stroke-width="2.4"/>' +
      '<circle cx="50" cy="50" r="34" stroke="var(--c2)" stroke-dasharray="6 4" stroke-width="2.2"/>' +
      '<circle cx="50" cy="50" r="25" fill="#05070d" stroke="var(--c2)" stroke-width="2.4"/>' +
      '<path d="M50 25A25 25 0 0 1 50 75A12.5 12.5 0 0 1 50 50A12.5 12.5 0 0 0 50 25Z" fill="var(--c2)" stroke="none"/>' +
      '<circle cx="50" cy="37.5" r="3.8" fill="#05070d" stroke="none"/>' +
      '<circle cx="50" cy="62.5" r="3.8" fill="var(--c2)" stroke="none"/>' +
      "</g>",
  };

  /* Exact signature colors matching src/data/domains.ts and src/data/castingEmblems.ts */
  var SPECS = {
    cyan_sigil: { mot: "domcyan", c1: "#4ce6e6", c2: "#a6ffff" },
    violet_lotus: { mot: "domlotus", c1: "#c9a8ff", c2: "#f1e4ff" },
    dual_polarity_core: { mot: "dompolarity", c1: "#4caeff", c2: "#c8f4ff" },
    crimson_flame: { mot: "domflame", c1: "#ff5544", c2: "#ffb899" },
    arcane_aqua_seal: { mot: "domaqua", c1: "#3fb8ff", c2: "#b8f0ff" },
    black_box_domain: { mot: "domblackbox", c1: "#5eead4", c2: "#818cf8" },
    aldercrest_eclipse_domain: { mot: "domeldrich", c1: "#f43f5e", c2: "#38bdf8" },
    binding_shrine_domain: { mot: "domshrine", c1: "#f59e0b", c2: "#fde68a" },

    crimson_eye_ritual: { mot: "csteye", c1: "#e11d48", c2: "#fb7185" },
    monochrome_eldritch_star: { mot: "csteldritch", c1: "#f1f5f9", c2: "#cbd5e1" },
    magenta_hexagram_seal: { mot: "cstmagenta", c1: "#d946ef", c2: "#f0abfc" },
    violet_pentagram_matrix: { mot: "cstviolet", c1: "#a855f7", c2: "#d8b4fe" },
    white_alchemical_clockwork: { mot: "cstclock", c1: "#e2e8f0", c2: "#94a3b8" },
    scarlet_dragon_crest: { mot: "cstdragon", c1: "#ef4444", c2: "#fca5a5" },
    crimson_dual_ring_hexagram: { mot: "cstdualhex", c1: "#f43f5e", c2: "#fecdd3" },
    blood_pentagram_seal: { mot: "cstblood", c1: "#dc2626", c2: "#f87171" },
    cyan_sun_crescent: { mot: "cstcelestial", c1: "#67e8f9", c2: "#cffafe" },
    green_chaos_arrows: { mot: "cstchaos", c1: "#4ade80", c2: "#bbf7d0" },
    gold_celtic_knot: { mot: "cstceltic", c1: "#fbbf24", c2: "#fef08a" },
    solar_orange_triangle: { mot: "cstsolar", c1: "#fb923c", c2: "#fed7aa" },
    amethyst_circuit_mandala: { mot: "cstcircuit", c1: "#c084fc", c2: "#f0abfc" },
    emerald_crescent_hexagram: { mot: "cstemerald", c1: "#34d399", c2: "#a7f3d0" },
    rose_web_matrix: { mot: "cstrose", c1: "#fb7185", c2: "#fecdd3" },
    aqua_honeycomb_seal: { mot: "csthoneycomb", c1: "#22d3ee", c2: "#a5f3fc" },
    indigo_yinyang_lattice: { mot: "cstyinyang", c1: "#60a5fa", c2: "#e0f2fe" },
  };

  var BY_MOT = {};
  Object.keys(SPECS).forEach(function (id) {
    BY_MOT[SPECS[id].mot] = id;
  });

  /* Ordered identically to src/lib/ability-emblem-resolver.ts (domains first, then 17 casting seals). */
  var RULES = [
    [/black[\s_-]*box|damian.*domain|domain.*damian|containment[\s_-]*vault/i, "black_box_domain"],
    [/aldercrest[\s_-]*eclipse|eldrich.*domain|domain.*eldrich|cursed[\s_-]*domain/i, "aldercrest_eclipse_domain"],
    [/shrine[\s_-]*of[\s_-]*binding|binding[\s_-]*vow[\s_-]*domain|domain[\s_-]*expansion/i, "binding_shrine_domain"],
    [/violet[\s_-]*lotus|lotus[\s_-]*domain|asetra.*domain|dream[\s_-]*domain|mind[\s_-]*domain/i, "violet_lotus"],
    [/dual[\s_-]*polarity|polarity[\s_-]*core|balance[\s_-]*domain|sovereign[\s_-]*balance/i, "dual_polarity_core"],
    [/crimson[\s_-]*flame[\s_-]*(?:domain|seal)?|ritual[\s_-]*domain|demonic[\s_-]*domain/i, "crimson_flame"],
    [/arcane[\s_-]*aqua|aqua[\s_-]*seal|cryo[\s_-]*domain|frost[\s_-]*domain/i, "arcane_aqua_seal"],
    [/cyan[\s_-]*sigil|pact[\s_-]*seal[\s_-]*domain|card[\s_-]*domain/i, "cyan_sigil"],

    [/omen[\s_-]*sight|premonit|fractures in fate|foresight|prophec|crimson[\s_-]*eye/i, "crimson_eye_ritual"],
    [/paleborne[\s_-]*nightmare|eldritch[\s_-]*star/i, "monochrome_eldritch_star"],
    [/rune[\s_-]*magic|magenta[\s_-]*hexagram/i, "magenta_hexagram_seal"],
    [/dark[\s_-]*magic|black[\s_-]*magic|violet[\s_-]*pentagram/i, "violet_pentagram_matrix"],
    [/ancient[\s_-]*art|alchemical[\s_-]*clockwork/i, "white_alchemical_clockwork"],
    [/draconic[\s_-]*flame|scarlet[\s_-]*dragon/i, "scarlet_dragon_crest"],
    [/demonic[\s_-]*hemokinesis|dual[\s_-]*ring[\s_-]*hexagram/i, "crimson_dual_ring_hexagram"],
    [/blood[\s_-]*art|bloodbinding|blood[\s_-]*pentagram/i, "blood_pentagram_seal"],
    [/oneirokinesis|dream[\s_-]*magic|lucid[\s_-]*dream|sun[\s_-]*(?:&|and)[\s_-]*crescent/i, "cyan_sun_crescent"],
    [/chaos[\s_-]*magic|chaos[\s_-]*arrows/i, "green_chaos_arrows"],
    [/^(?!.*qahr).*\bauthority\b|celtic[\s_-]*knot/i, "gold_celtic_knot"],
    [/red[\s_-]*flame[\s_-]*magic|solar[\s_-]*orange[\s_-]*triangle/i, "solar_orange_triangle"],
    [/aldercrest[\s_-]*arcane|honeycomb[\s_-]*seal/i, "aqua_honeycomb_seal"],
    [/arcane[\s_-]*magic|magic[\s_-]*cast|circuit[\s_-]*mandala/i, "amethyst_circuit_mandala"],
    [/\bhealing\b|emerald[\s_-]*crescent/i, "emerald_crescent_hexagram"],
    [/psychological[\s_-]*manipulation|psychological[\s_-]*dominion|rose[\s_-]*web/i, "rose_web_matrix"],
    [/chaos[\s_-]*(?:&|and)[\s_-]*order|indigo[\s_-]*yin[\s_-]*yang/i, "indigo_yinyang_lattice"],
  ];

  function norm(s) {
    try {
      if (window.__codexNorm) return window.__codexNorm(String(s || "").replace(/\*$/, ""));
    } catch (e) {}
    return String(s || "").replace(/\*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function matchRules(text) {
    if (!text) return null;
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(text)) return RULES[i][1];
    }
    return null;
  }

  /**
   * Resolves a Domain or Casting emblem ID for an ability, respecting manual admin picks.
   * Returns null if an admin explicitly selected an OLD native emblem OR if no rule matches.
   */
  function resolve(name, desc, brId) {
    var nk = norm(name);
    var meta = (window.__codexAbilityMeta && window.__codexAbilityMeta[nk]) || null;
    if (meta && meta.emblem) {
      return SPECS[meta.emblem] ? meta.emblem : null;
    }
    var eov = (window.__codexEmblemOv && window.__codexEmblemOv[nk]) || "";
    if (eov) {
      return BY_MOT[eov] || null;
    }
    var cleanName = String(name || "").replace(/[_-]/g, " ").replace(/\*$/, "").trim().toLowerCase();
    var hit = matchRules(cleanName);
    if (hit) return hit;
    var cleanDesc = String(desc || "").trim().toLowerCase();
    if (cleanDesc) {
      hit = matchRules(cleanDesc);
      if (hit) return hit;
    }
    if (brId === "domain") return "binding_shrine_domain";
    return null;
  }

  var cache = {};

  function getCharAbilityColor(charName, abilityName) {
    if (!charName || !abilityName) return null;
    try {
      if (window.__codexAstral && typeof window.__codexAstral.getCharAbilityColor === "function") {
        return window.__codexAstral.getCharAbilityColor(charName, abilityName);
      }
    } catch (e) {}
    var ck = norm(charName);
    var ak = norm(abilityName);
    if (!ck || !ak) return null;
    var sources = [];
    try {
      if (window.__codexFeed && window.__codexFeed.charAbilityColors) {
        sources.push(window.__codexFeed.charAbilityColors);
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem("scu-char-ability-colors");
      if (raw) sources.push(JSON.parse(raw));
    } catch (e) {}
    for (var i = 0; i < sources.length; i++) {
      var m = sources[i];
      if (!m || typeof m !== "object") continue;
      var bucket = m[ck];
      if (bucket && bucket[ak] && /^#[0-9a-fA-F]{6}$/.test(bucket[ak].primary)) {
        var entry = bucket[ak];
        return {
          p: entry.primary,
          s: entry.secondary && /^#[0-9a-fA-F]{6}$/.test(entry.secondary) ? entry.secondary : entry.primary,
        };
      }
    }
    return null;
  }

  function emA(name, desc, brId, sz, lvl, st, charName) {
    var id = resolve(name, desc, brId);
    if (!id) return null;
    var spec = SPECS[id];
    if (!spec) return null;
    var g = MOTS[spec.mot];
    if (!g) return null;
    var cc = charName ? getCharAbilityColor(charName, name) : null;
    var c1 = (cc && cc.p) || spec.c1;
    var c2 = (cc && cc.s) || spec.c2;
    var size = sz || 40;
    var pw = lvl || 0;
    var ck = id + "|" + size + "|" + pw + "|" + (st || "") + "|" + (cc ? c1 + "_" + c2 : "");
    if (cache[ck]) return cache[ck];
    var html =
      '<svg class="em cx-sigil sty-' +
      (st || "neon") +
      " pw" +
      pw +
      '" data-cx-sigil="' +
      id +
      '" viewBox="0 0 100 100" width="' +
      size +
      '" height="' +
      size +
      '" style="--c1:' +
      c1 +
      ";--c2:" +
      c2 +
      '" aria-hidden="true">' +
      '<circle cx="50" cy="50" r="46" fill="#05070d" fill-opacity=".88" stroke="' +
      c1 +
      '" stroke-opacity=".35" stroke-width="1.2"/>' +
      g +
      "</svg>";
    cache[ck] = html;
    return html;
  }

  function registerMots() {
    if (window.__codexMOT) {
      Object.keys(MOTS).forEach(function (k) {
        window.__codexMOT[k] = MOTS[k];
      });
    }
  }

  function refresh() {
    cache = {};
    registerMots();
    try {
      if (typeof window.__codexClearEmblemCache === "function") window.__codexClearEmblemCache();
    } catch (e) {}
    try {
      if (window.__codexApi && typeof window.__codexApi.render === "function") {
        window.__codexApi.render();
      }
    } catch (e) {}
  }

  window.__codexSigil = {
    MOTS: MOTS,
    SPECS: SPECS,
    BY_MOT: BY_MOT,
    RULES: RULES,
    resolve: resolve,
    emA: emA,
    registerMots: registerMots,
    refresh: refresh,
  };

  /* Register motifs and purge initial EC cache immediately; re-render once all bridge scripts finish loading. */
  cache = {};
  registerMots();
  try {
    if (typeof window.__codexClearEmblemCache === "function") window.__codexClearEmblemCache();
  } catch (e) {}
  setTimeout(function () {
    try {
      if (window.__codexApi && typeof window.__codexApi.render === "function") {
        window.__codexApi.render();
      }
    } catch (e) {}
  }, 0);
})();
