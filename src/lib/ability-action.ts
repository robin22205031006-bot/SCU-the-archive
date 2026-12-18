/** Browser-safe choreography for the "Ability in Action" page: how a fighter uses each ability. */
import { abilityFxRecipe, type FxMotif } from "@/lib/ability-fx";

export type Gender = "male" | "female";
export type PoseName =
  | "stand"
  | "guard"
  | "crouch"
  | "dash"
  | "punch"
  | "kick"
  | "cast"
  | "raise"
  | "slashUp"
  | "slashDown"
  | "knee"
  | "stomp"
  | "leap"
  | "flip"
  | "windUp"
  | "lunge"
  | "spinCut"
  | "throw"
  | "kneelFinish"
  | "waterDraw"
  | "waterSweep"
  | "assassinGuard"
  | "aerialTuck"
  | "swordDraw";
export type Fx =
  | "charge"
  | "trail"
  | "projectile"
  | "impact"
  | "wave"
  | "slash"
  | "aura"
  | "beam"
  | "waterRibbon"
  | "waterSpiral"
  | "waterCrash"
  | "shadowPool"
  | "shadowSlash"
  | "kunai"
  | "lightning"
  | "orb"
  | "blast"
  | "bloodSpike"
  | "bloodSpray"
  | "earthShatter"
  | "fireCleave"
  | "chaosRift"
  | "shockwave"
  | "ripple"
  | "debris"
  | "embers";
export type Cam =
  "wide" | "close" | "punch" | "track" | "low" | "air" | "orbit" | "overhead" | "rush" | "dutch";
export interface Seg {
  pose: PoseName;
  d: number;
  x: number;
  y?: number;
  roll?: number;
  fx?: Fx[];
  label: string;
  /** Camera framing for this beat (auto from fx when omitted). */ cam?: Cam;
  /** Opponent launch height (fraction of stage). */ launch?: number;
  /** Seconds to freeze on the key pose before the next move (anime hold). */ hold?: number;
}
export type ActionStyle =
  | "dashStrike"
  | "speedBlitz"
  | "projectile"
  | "groundWave"
  | "spinBlade"
  | "slashCombo"
  | "beastPounce"
  | "aura"
  | "beam"
  | "blink";

const MOTIF_STYLE: Record<FxMotif, ActionStyle> = {
  lightning: "dashStrike",
  flame: "projectile",
  water: "projectile",
  frost: "projectile",
  blood: "projectile",
  void: "beam",
  arcane: "projectile",
  chaos: "projectile",
  mind: "beam",
  prism: "beam",
  judgement: "aura",
  portal: "blink",
  wind: "spinBlade",
  earth: "groundWave",
  impact: "groundWave",
  nature: "groundWave",
  blade: "slashCombo",
  beast: "beastPounce",
  heal: "aura",
  chrono: "aura",
  shadow: "blink",
  ghost: "blink",
  tech: "beam",
  beam: "beam",
};
const KEY_STYLE: Record<string, ActionStyle> = {
  white_lightning_drive: "speedBlitz",
  super_speed: "speedBlitz",
  speed: "speedBlitz",
  hyperkinesis: "speedBlitz",
  red_lightning: "beam",
  purple_lightning: "projectile",
  crimson_astrapo: "dashStrike",
  combat_specialist: "dashStrike",
  super_soldier: "dashStrike",
  psychokinetic_daggers: "projectile",
  assassin: "blink",
  long_range_overwatch: "beam",
  long_range: "beam",
  domain_expansion: "aura",
  fire_guardian: "aura",
  water_guardian: "aura",
  wind_guardian: "aura",
  earth_guardian: "aura",
  nature_guardian: "aura",
  sky_guardian: "aura",
  qahr_al_wujud: "aura",
  architect_cube_guardian: "aura",
  authority: "aura",
  athenas_judgement: "beam",
  duskmoor_blue_flame: "slashCombo",
  draconic_flame: "beam",
  demonic_hemokinesis: "projectile",
  bloodbinding: "aura",
  shishjutsu: "aura",
  ethereal_splicing: "blink",
  omen_sight: "aura",
  umbra_control: "blink",
  errorcore: "aura",
  velocity_genome: "speedBlitz",
  mimic_form: "beastPounce",
  blades: "slashCombo",
  energy: "projectile",
  wind_surge: "spinBlade",
  aldercrest_arcane: "projectile",
  vanguard_x_protocol: "dashStrike",
  sentinel_frame_tech: "beam",
  ghost_01_armament: "blink",
  azure_revenant_state: "blink",
  paleborne_nightmare: "aura",
  prismorph: "slashCombo",
  manipulation: "aura",
};
export function actionStyle(name: string): ActionStyle {
  const r = abilityFxRecipe(name);
  return KEY_STYLE[r.key] ?? MOTIF_STYLE[r.motif];
}

const STYLE_NOTE: Record<ActionStyle, string> = {
  dashStrike:
    "Charges the power into the body, closes the distance in one burst and lands it point-blank.",
  speedBlitz:
    "Uses the power for speed rather than damage: hits from several angles before the opponent can react.",
  projectile: "Gathers the power in the hands and throws it across the field.",
  groundWave: "Drives the power into the ground so it erupts under the opponent.",
  spinBlade: "Spins to wind up the current and releases it as cutting blades.",
  slashCombo: "A close-range weapon combo: step in, rising cut, falling cut.",
  beastPounce: "Lets the beast take over, then pounces and mauls.",
  aura: "Raises a field around the body; the opponent is hit by the field itself.",
  beam: "Plants the feet, focuses, and fires a sustained beam.",
  blink: "Vanishes, reappears behind the opponent, and strikes from the blind side.",
};
export function actionNote(name: string) {
  return STYLE_NOTE[actionStyle(name)];
}

/** Timeline in seconds; x is a fraction of stage width from centre (-0.5..0.5). Target stands at TARGET_X. */
export const TARGET_X = 0.3;
export function choreography(name: string, g: Gender, style: FightStyleId = "auto"): Seg[] {
  return stylize(baseChoreo(name, g), style, g);
}
function baseChoreo(name: string, g: Gender): Seg[] {
  const f = g === "female";
  const hit: PoseName = f ? "kick" : "punch";
  const st = actionStyle(name);
  const open: Seg[] = [
    { pose: "stand", d: 0.5, x: -0.32, label: "Ready" },
    { pose: "guard", d: 0.35, x: -0.32, label: "Guard up" },
  ];
  const end: Seg[] = [
    { pose: "guard", d: 0.45, x: -0.05, label: "Recover" },
    { pose: "stand", d: 0.6, x: -0.32, label: "Reset" },
  ];
  switch (st) {
    case "dashStrike":
      return [
        ...open,
        { pose: "crouch", d: 0.6, x: -0.32, fx: ["charge"], label: "Charge" },
        ...(f
          ? [
              {
                pose: "flip" as PoseName,
                d: 0.35,
                x: -0.05,
                y: 0.18,
                fx: ["trail" as Fx],
                label: "Aerial approach",
              },
            ]
          : [
              {
                pose: "dash" as PoseName,
                d: 0.3,
                x: 0.05,
                fx: ["trail" as Fx],
                label: "Burst dash",
              },
            ]),
        {
          pose: hit,
          d: 0.18,
          x: 0.17,
          fx: ["trail"],
          label: f ? "Spinning kick" : "Point-blank strike",
        },
        { pose: hit, d: 0.5, x: 0.17, fx: ["impact"], label: "Impact" },
        ...end,
      ];
    case "speedBlitz":
      return [
        ...open,
        { pose: "crouch", d: 0.35, x: -0.32, fx: ["charge"], label: "Lean in" },
        { pose: "dash", d: 0.14, x: 0.18, fx: ["trail"], label: "Blitz" },
        { pose: hit, d: 0.12, x: 0.2, fx: ["impact"], label: "Hit 1" },
        { pose: "dash", d: 0.14, x: 0.45, y: 0.1, fx: ["trail"], label: "Reposition" },
        {
          pose: f ? "flip" : "knee",
          d: 0.14,
          x: 0.4,
          y: 0.08,
          fx: ["impact"],
          label: "Hit 2 (blind side)",
        },
        { pose: "dash", d: 0.16, x: 0.1, fx: ["trail"], label: "Cross back" },
        { pose: hit, d: 0.4, x: 0.17, fx: ["impact"], label: "Finisher" },
        ...end,
      ];
    case "projectile":
      return [
        ...open,
        { pose: "raise", d: 0.55, x: -0.32, fx: ["charge"], label: "Gather" },
        { pose: "cast", d: 0.2, x: -0.29, label: "Throw" },
        { pose: "cast", d: 0.45, x: -0.29, fx: ["projectile"], label: "In flight" },
        { pose: "guard", d: 0.55, x: -0.3, fx: ["impact"], label: "Impact" },
        { pose: "stand", d: 0.5, x: -0.32, label: "Reset" },
      ];
    case "beam":
      return [
        ...open,
        { pose: "crouch", d: 0.4, x: -0.32, fx: ["charge"], label: "Focus" },
        { pose: "cast", d: 0.2, x: -0.32, label: "Aim" },
        { pose: "cast", d: 0.9, x: -0.34, fx: ["beam", "impact"], label: "Sustained beam" },
        { pose: "stand", d: 0.6, x: -0.32, label: "Reset" },
      ];
    case "groundWave":
      return [
        ...open,
        f
          ? { pose: "leap", d: 0.35, x: -0.22, y: 0.2, fx: ["trail"], label: "Leap" }
          : { pose: "knee", d: 0.4, x: -0.32, fx: ["charge"], label: "Knee up" },
        { pose: "stomp", d: 0.15, x: f ? -0.15 : -0.3, label: f ? "Ground slam" : "Stomp" },
        { pose: "stomp", d: 0.5, x: f ? -0.15 : -0.3, fx: ["wave"], label: "Eruption travels" },
        { pose: "guard", d: 0.5, x: f ? -0.15 : -0.3, fx: ["impact"], label: "Impact" },
        { pose: "stand", d: 0.5, x: -0.32, label: "Reset" },
      ];
    case "spinBlade":
      return [
        ...open,
        { pose: "crouch", d: 0.3, x: -0.32, fx: ["charge"], label: "Wind up" },
        f
          ? {
              pose: "spinCut",
              d: 0.32,
              x: -0.25,
              y: 0.08,
              fx: ["slash"],
              label: "Spinning scarf cut",
              hold: 0.12,
            }
          : { pose: "kick", d: 0.3, x: -0.25, fx: ["slash"], label: "Spin kick", hold: 0.1 },
        { pose: "guard", d: 0.45, x: -0.25, fx: ["projectile"], label: "Blades fly" },
        { pose: "guard", d: 0.5, x: -0.25, fx: ["impact"], label: "Impact" },
        { pose: "stand", d: 0.5, x: -0.32, label: "Reset" },
      ];
    case "slashCombo":
      return f
        ? [
            ...open,
            {
              pose: "windUp",
              d: 0.35,
              x: -0.3,
              fx: ["charge"],
              label: "Raise the blade",
              hold: 0.15,
            },
            { pose: "lunge", d: 0.22, x: 0.08, fx: ["trail"], label: "Lunge" },
            { pose: "spinCut", d: 0.2, x: 0.12, fx: ["slash"], label: "Spinning cut", hold: 0.08 },
            { pose: "leap", d: 0.3, x: 0.02, y: 0.18, label: "Leap back" },
            { pose: "throw", d: 0.4, x: -0.05, y: 0.1, fx: ["projectile"], label: "Thrown arc" },
            {
              pose: "kneelFinish",
              d: 0.45,
              x: 0.12,
              fx: ["slash", "impact"],
              label: "Ground finish",
              hold: 0.2,
            },
            ...end,
          ]
        : [
            ...open,
            {
              pose: "windUp",
              d: 0.4,
              x: -0.3,
              fx: ["charge"],
              label: "Overhead wind-up",
              hold: 0.18,
            },
            { pose: "dash", d: 0.25, x: 0.08, fx: ["trail"], label: "Step in" },
            {
              pose: "slashDown",
              d: 0.18,
              x: 0.14,
              fx: ["slash", "impact"],
              label: "Attack 01 · crushing cut",
              hold: 0.15,
            },
            { pose: "windUp", d: 0.25, x: 0.12, label: "Re-chamber" },
            {
              pose: "spinCut",
              d: 0.2,
              x: 0.15,
              fx: ["slash"],
              label: "Attack 02 · sweeping crescent",
              hold: 0.12,
            },
            { pose: "kneelFinish", d: 0.45, x: 0.15, fx: ["impact"], label: "Finish" },
            ...end,
          ];
    case "beastPounce":
      return [
        ...open,
        { pose: "crouch", d: 0.8, x: -0.32, fx: ["charge", "aura"], label: "The beast takes over" },
        { pose: "leap", d: 0.35, x: 0.05, y: 0.2, fx: ["trail"], label: "Pounce" },
        { pose: "crouch", d: 0.15, x: 0.16, fx: ["impact"], label: "Maul" },
        { pose: hit, d: 0.4, x: 0.17, fx: ["impact"], label: "Rend" },
        ...end,
      ];
    case "aura":
      return [
        ...open,
        { pose: "raise", d: 0.7, x: -0.25, fx: ["charge", "aura"], label: "Raise the field" },
        { pose: "cast", d: 0.8, x: -0.25, fx: ["aura", "wave"], label: "Field expands" },
        { pose: "cast", d: 0.5, x: -0.25, fx: ["aura", "impact"], label: "Opponent caught" },
        { pose: "stand", d: 0.5, x: -0.32, label: "Reset" },
      ];
    case "blink":
      return [
        ...open,
        { pose: "crouch", d: 0.35, x: -0.32, fx: ["charge"], label: "Fade" },
        { pose: "dash", d: 0.12, x: 0.48, fx: ["trail"], label: "Vanish" },
        { pose: f ? "kick" : "slashDown", d: 0.18, x: 0.42, fx: ["slash"], label: "Behind you" },
        { pose: "guard", d: 0.45, x: 0.42, fx: ["impact"], label: "Impact" },
        { pose: "dash", d: 0.15, x: -0.32, fx: ["trail"], label: "Withdraw" },
        { pose: "stand", d: 0.45, x: -0.32, label: "Reset" },
      ];
  }
}
/** Each fighter moves differently: tempo, footwork, combos and finishers are layered over the ability's base move. */
export type FightStyleId =
  | "auto"
  | "speedster"
  | "aerial"
  | "brawler"
  | "duelist"
  | "juggernaut"
  | "tactician"
  | "feral"
  | "caster";
export const FIGHT_STYLES: Record<
  Exclude<FightStyleId, "auto">,
  { label: string; note: string }
> = {
  speedster: {
    label: "Speedster",
    note: "Zig-zag footwork, hits from several angles, never stands still.",
  },
  aerial: {
    label: "Aerial striker",
    note: "Launches the opponent and finishes in the air with a diving strike.",
  },
  brawler: {
    label: "Brawler",
    note: "Walks straight in and chains punches and kicks before the power lands.",
  },
  duelist: {
    label: "Duelist",
    note: "Reads the attack, parries, then counters in one clean lunge.",
  },
  juggernaut: {
    label: "Juggernaut",
    note: "Slow, heavy, unstoppable: long wind-ups and ground-cracking hits.",
  },
  tactician: {
    label: "Tactician",
    note: "Side-steps out of range, waits for the opening, strikes once.",
  },
  feral: { label: "Feral", note: "Low, crouched, relentless lunges and pounces like an animal." },
  caster: {
    label: "Caster",
    note: "Keeps distance, builds the power, releases it with full force.",
  },
};
/** Story characters' fighting styles, from how the archive describes them. */
const WHO_STYLE: Record<string, FightStyleId> = {
  weston: "speedster",
  zayn: "aerial",
  dorian: "tactician",
  john: "duelist",
  lucas: "speedster",
  khalid: "juggernaut",
  liam: "caster",
  aariz: "feral",
  elizah: "duelist",
  norman: "brawler",
  agnus: "juggernaut",
  enemy: "juggernaut",
};
export function styleFor(who: string): FightStyleId {
  return WHO_STYLE[who.toLowerCase().split(/\s/)[0] ?? ""] ?? "auto";
}
function stylize(segs: Seg[], st: FightStyleId, g: Gender): Seg[] {
  if (st === "auto") return segs;
  const tempo = {
    speedster: 0.7,
    aerial: 0.85,
    brawler: 0.9,
    duelist: 0.95,
    juggernaut: 1.35,
    tactician: 1,
    feral: 0.8,
    caster: 1.1,
  }[st];
  let out: Seg[] = segs.map((s) =>
    s.hold === undefined
      ? { ...s, d: s.d * tempo }
      : { ...s, d: s.d * tempo, hold: s.hold * (st === "juggernaut" ? 1.6 : 1) },
  );
  const hitAt = out.findIndex((s) => s.fx?.includes("impact"));
  const at = hitAt < 0 ? out.length - 2 : hitAt;
  const ins = (i: number, add: Seg[]) => {
    out = [...out.slice(0, i), ...add, ...out.slice(i)];
  };
  const hit = g === "female" ? "kick" : "punch";
  switch (st) {
    case "speedster":
      ins(2, [
        { pose: "dash", d: 0.1, x: -0.1, y: 0.04, fx: ["trail"], label: "Zig", cam: "track" },
        { pose: "dash", d: 0.1, x: -0.22, fx: ["trail"], label: "Zag", cam: "track" },
        { pose: "dash", d: 0.1, x: 0.1, y: 0.06, fx: ["trail"], label: "Feint", cam: "track" },
      ]);
      break;
    case "aerial":
      out.splice(
        out.length - 2,
        0,
        {
          pose: "kick",
          d: 0.16,
          x: 0.2,
          fx: ["impact"],
          label: "Launcher",
          launch: 0.32,
          cam: "low",
        },
        {
          pose: "leap",
          d: 0.22,
          x: 0.24,
          y: 0.34,
          fx: ["trail"],
          label: "Chase into the air",
          launch: 0.36,
          cam: "air",
        },
        {
          pose: "spinCut",
          d: 0.14,
          x: 0.27,
          y: 0.38,
          fx: ["slash"],
          label: "Air combo",
          launch: 0.38,
          cam: "air",
          hold: 0.06,
        },
        {
          pose: "slashDown",
          d: 0.16,
          x: 0.28,
          y: 0.2,
          fx: ["slash", "impact"],
          label: "Diving spike",
          launch: 0,
          cam: "punch",
          hold: 0.14,
        },
      );
      break;
    case "brawler":
      ins(at, [
        { pose: "dash", d: 0.18, x: 0.12, fx: ["trail"], label: "Step in", cam: "track" },
        { pose: "punch", d: 0.1, x: 0.16, fx: ["impact"], label: "Jab", cam: "close" },
        { pose: "kick", d: 0.12, x: 0.16, fx: ["impact"], label: "Body kick", cam: "close" },
        { pose: "knee", d: 0.12, x: 0.17, fx: ["impact"], label: "Knee", cam: "punch" },
      ]);
      break;
    case "duelist":
      ins(2, [
        { pose: "guard", d: 0.3, x: -0.05, label: "Read the attack", cam: "close", hold: 0.15 },
        { pose: "crouch", d: 0.12, x: -0.08, fx: ["slash"], label: "Parry", cam: "punch" },
        {
          pose: "lunge",
          d: 0.16,
          x: 0.16,
          fx: ["trail", "impact"],
          label: "Counter",
          cam: "punch",
          hold: 0.1,
        },
      ]);
      break;
    case "juggernaut":
      ins(2, [
        { pose: "stomp", d: 0.35, x: -0.2, fx: ["wave"], label: "Heavy step", cam: "low" },
        { pose: "stomp", d: 0.35, x: -0.08, fx: ["wave"], label: "Heavy step", cam: "low" },
      ]);
      out.splice(
        out.length - 2,
        0,
        {
          pose: "windUp",
          d: 0.45,
          x: 0.1,
          fx: ["charge"],
          label: "Hammer wind-up",
          cam: "close",
          hold: 0.2,
        },
        {
          pose: "stomp",
          d: 0.2,
          x: 0.14,
          fx: ["impact", "wave"],
          label: "Crushing blow",
          cam: "punch",
          hold: 0.2,
        },
      );
      break;
    case "tactician":
      ins(2, [
        {
          pose: "dash",
          d: 0.2,
          x: -0.4,
          y: 0.02,
          fx: ["trail"],
          label: "Side-step out",
          cam: "wide",
        },
        { pose: "guard", d: 0.4, x: -0.38, label: "Wait for the opening", cam: "close", hold: 0.2 },
      ]);
      break;
    case "feral":
      out = out.map((s) =>
        s.pose === "stand" || s.pose === "guard" ? { ...s, pose: "crouch" as PoseName } : s,
      );
      ins(at, [
        { pose: "leap", d: 0.2, x: 0.05, y: 0.15, fx: ["trail"], label: "Pounce", cam: "track" },
        { pose: "crouch", d: 0.1, x: 0.15, fx: ["impact"], label: "Claw", cam: "punch" },
        {
          pose: "leap",
          d: 0.16,
          x: -0.05,
          y: 0.1,
          fx: ["trail"],
          label: "Bound back",
          cam: "track",
        },
        { pose: "lunge", d: 0.14, x: 0.16, fx: ["impact"], label: "Lunge again", cam: "punch" },
      ]);
      break;
    case "caster":
      ins(2, [
        { pose: "dash", d: 0.22, x: -0.42, fx: ["trail"], label: "Back off", cam: "wide" },
        {
          pose: "raise",
          d: 0.55,
          x: -0.42,
          fx: ["charge", "aura"],
          label: "Build the power",
          cam: "close",
          hold: 0.15,
        },
      ]);
      break;
  }
  void hit;
  return out;
}
export function totalDuration(segs: Seg[]) {
  return segs.reduce((a, s) => a + s.d + (s.hold ?? 0), 0);
}

export type Weapon =
  "none" | "sword" | "spear" | "daggers" | "kara" | "scythe" | "greatsword" | "hammer";
/** Bladed styles carry a weapon: men a heavy sword, women a spear/glaive (as in the fire-sword sheets). */
export function weaponFor(name: string, g: Gender): Weapon {
  const st = actionStyle(name);
  const r = abilityFxRecipe(name);
  if (st === "slashCombo" || r.motif === "blade") return g === "female" ? "spear" : "sword";
  if (st === "spinBlade" && g === "female") return "spear";
  return "none";
}

/** A fight from the archive, replayed beat by beat. Quotes are verbatim from the imported lore. */
export interface FightBeat {
  who: string;
  ability: string;
  gender: Gender;
  label: string;
}
export interface StoryFight {
  id: string;
  title: string;
  when: string;
  quote: string;
  beats: FightBeat[];
  note?: string;
}
export const STORY_FIGHTS: StoryFight[] = [
  {
    id: "lucas",
    title: "Zayn & Weston vs Lucas",
    when: "The Sentinels",
    quote:
      "when zayn and weston was fighting against lucas . who was a hybrid from dew from experiment...the fight was to intense for even these two..",
    beats: [
      {
        who: "Weston",
        ability: "white_lightning_drive",
        gender: "male",
        label: "Weston blitzes Lucas from every angle",
      },
      {
        who: "Zayn",
        ability: "red_lightning",
        gender: "male",
        label: "Zayn fires Dorian's red lightning",
      },
      {
        who: "Lucas",
        ability: "super_speed",
        gender: "male",
        label: "Lucas answers at the same speed",
      },
    ],
  },
  {
    id: "catastrophe",
    title: "The city-bomb catastrophe",
    when: "Season 5",
    quote:
      "Weston and Zayn fight a superstrong and very fast enemy who attempts to destroy the city with a bomb, but an injured Weston intercepts the blast with his own body while Zayn launches a final aerial attack.",
    beats: [
      {
        who: "Enemy",
        ability: "destructive",
        gender: "male",
        label: "The enemy charges the city-level blast",
      },
      {
        who: "Weston",
        ability: "white_lightning_drive",
        gender: "male",
        label: "Injured Weston intercepts the blast",
      },
      {
        who: "Zayn",
        ability: "crimson_astrapo",
        gender: "male",
        label: "Zayn's final aerial attack",
      },
    ],
  },
  {
    id: "diablo",
    title: "Dorian, Eldrich & Norman vs Diablo",
    when: "Dorian's youth",
    quote:
      "Dorian was not in his prime because he was only a kid back then.but his battle iq and potential he alongside eldrich and norman faught diablo and his army.",
    beats: [
      {
        who: "Dorian",
        ability: "red_lightning",
        gender: "male",
        label: "Young Dorian's red lightning",
      },
      {
        who: "Norman",
        ability: "combat_specialist",
        gender: "male",
        label: "Norman's bravery up close",
      },
    ],
    note: "Eldrich's ability isn't described in the story yet.",
  },
  {
    id: "cube",
    title: "Dorian & Eldrich vs Khalid",
    when: "1516 · The great battle against Khalid",
    quote:
      "Dorian and Eldrich face Khalid; Norman is absent. Dorian loses his arm shielding Eldrich, scars Khalid for good, and dies in his last stand. Khalid then curses Eldrich half-demonic.",
    beats: [
      {
        who: "Dorian",
        ability: "red_lightning",
        gender: "male",
        label: "Dorian's red lightning spark",
      },
      {
        who: "Khalid",
        ability: "demonic_hemokinesis",
        gender: "male",
        label: "Khalid overpowers him",
      },
      {
        who: "Eldrich",
        ability: "ancient_art",
        gender: "male",
        label: "Eldrich stands with Aldercrest magic",
      },
    ],
  },
  {
    id: "aariz",
    title: "Aariz vs Elizah",
    when: "Season 3",
    quote:
      "in season 3 mid,aariz fights elizah ,as he wants to fight the strongest and always hyped up for fighting strongest",
    beats: [
      {
        who: "Aariz",
        ability: "beast_transformation",
        gender: "male",
        label: "Aariz lets his beast instinct loose",
      },
      { who: "Elizah", ability: "combat_specialist", gender: "male", label: "Elizah answers" },
    ],
    note: "Which power Elizah uses here isn't written in the story; shown as close combat.",
  },
  {
    id: "agnus",
    title: "Zayn vs Agnus",
    when: "The Sentinels",
    quote: "after agnus and zayn fight where zayn ends agnus.his father.who is a greater in power.",
    beats: [
      {
        who: "Agnus",
        ability: "destructive_legendary",
        gender: "male",
        label: "Agnus, greater in power",
      },
      { who: "Zayn", ability: "red_lightning", gender: "male", label: "Zayn ends it" },
    ],
    note: "Agnus's exact power isn't described; shown as raw destruction.",
  },
];
