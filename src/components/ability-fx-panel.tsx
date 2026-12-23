import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FxChains, FxLibrary, FxSimulator } from "@/components/ability-fx-library";
import { CodexFxStage } from "@/components/codex-fx/codex-fx-stage";
import { hydrateAbilityRegistry } from "@/hooks/use-ability-registry";
import { useAppMotion } from "@/hooks/use-app-motion";
import { abilityDef } from "@/lib/abilities";
import { SpoilerToggle } from "@/lib/spoiler-mask";
import {
  AbilityProvider,
  useAbilityContext,
  useOptionalAbilityContext,
} from "@/context/AbilityContext";

const TABS = [
  { id: "codex", label: "Codex Plates (31 / 122)" },
  { id: "library", label: "Index" },
  { id: "chains", label: "Ascension chains" },
  { id: "sim", label: "Combat simulator" },
] as const;

const CODEX_EASE = [0.2, 0.8, 0.2, 1] as const;

function CodexAstrolabeCrest({ animated }: { animated: boolean }) {
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      className="pointer-events-none absolute -right-14 -top-16 h-64 w-64 select-none opacity-45 dark:opacity-55 sm:h-72 sm:w-72"
    >
      <g
        className={animated ? "origin-center animate-[spin_42s_linear_infinite]" : undefined}
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      >
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="none"
          className="stroke-[#6b4fc4]/45 dark:stroke-[#b79cff]/55"
          strokeWidth="1"
          strokeDasharray="3 9"
        />
        <path
          d="M120 4 l4 9 -4 4 -4 -9z M120 236 l4 -9 -4 -4 -4 9z M4 120 l9 4 4 -4 -9 -4z M236 120 l-9 4 -4 -4 9 -4z"
          className="fill-[#6b4fc4]/50 dark:fill-[#b79cff]/70"
        />
      </g>
      <g
        className={
          animated ? "origin-center animate-[spin_28s_linear_infinite_reverse]" : undefined
        }
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      >
        <circle
          cx="120"
          cy="120"
          r="88"
          fill="none"
          className="stroke-[#6b4fc4]/30 dark:stroke-[#eadfff]/40"
          strokeWidth="1"
          strokeDasharray="20 10"
        />
      </g>
      <circle
        cx="120"
        cy="120"
        r="64"
        fill="none"
        className="stroke-[#6b4fc4]/35 dark:stroke-[#b79cff]/45"
        strokeWidth="1.25"
      />
      <rect
        x="112"
        y="112"
        width="16"
        height="16"
        rx="3"
        transform="rotate(45 120 120)"
        className="fill-[#6b4fc4]/30 stroke-[#6b4fc4]/55 dark:fill-[#eadfff]/20 dark:stroke-[#eadfff]/65"
        strokeWidth="1"
      />
    </svg>
  );
}

function AbilityFxPanelBody({ initialAbility }: { initialAbility?: string | undefined }) {
  const ctx = useAbilityContext();
  const { motionActive } = useAppMotion();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("codex");
  const [simKey, setSimKey] = useState<string | undefined>(() =>
    initialAbility ? abilityDef(initialAbility).key : ctx.abilityKey,
  );

  useEffect(() => {
    void hydrateAbilityRegistry(true);
  }, []);

  useEffect(() => {
    if (initialAbility) {
      const resolved = abilityDef(initialAbility).key;
      setSimKey(resolved);
      ctx.selectAbility(resolved, { triggerImpact: false });
    }
    // Sync only when initialAbility prop changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAbility]);

  const openSimulator = (key: string) => {
    const resolved = abilityDef(key).key;
    setSimKey(resolved);
    ctx.selectAbility(resolved);
    setTab("sim");
  };

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <header
        className="relative overflow-hidden rounded-[22px] border border-[#c9d0e2] bg-[radial-gradient(120%_95%_at_12%_0%,rgba(107,79,196,0.12),transparent_60%),linear-gradient(180deg,#ffffff,#f3f5fb)] p-6 dark:border-[#262c3e] dark:bg-[radial-gradient(95%_90%_at_15%_0%,rgba(48,30,92,0.58),transparent_65%),linear-gradient(180deg,#11141d,#090b11)] sm:p-8"
        data-testid="ability-fx-codex-header"
      >
        <CodexAstrolabeCrest animated={motionActive} />
        <div className="relative z-10 grid gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="grid max-w-2xl gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#5e42b8] dark:text-[#b79cff]">
                Sentinels Archive · Folio Plates
              </p>
              <h1 className="font-[family-name:'Cormorant_Garamond',Georgia,serif] text-4xl font-semibold leading-[1.02] tracking-tight text-[#161923] dark:text-[#f3eeff] sm:text-5xl">
                Ability FX
              </h1>
              <p className="text-sm leading-relaxed text-[#5a6378] dark:text-[#98a2bc]">
                Every canon ability presented as a calm astrolabe plate — paired with its tier,
                story context, wielders, ascension lineage, and combat reach.
              </p>
            </div>
            <SpoilerToggle scope="abilities" />
          </div>

          <div
            role="tablist"
            aria-label="Ability FX views"
            className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full border border-[#c9d0e2] bg-[#edeff6]/85 p-1 dark:border-[#262c3e] dark:bg-[#090b11]/85"
          >
            {TABS.map(({ id, label }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b79cff] ${
                    active
                      ? "text-[#0a0c12]"
                      : "text-[#5a6378] hover:text-[#161923] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="fx-codex-tab-indicator"
                      transition={
                        motionActive ? { duration: 0.34, ease: CODEX_EASE } : { duration: 0 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[linear-gradient(135deg,#b79cff,#eadfff)]"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={motionActive ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          exit={motionActive ? { opacity: 0, y: -4 } : undefined}
          transition={{ duration: motionActive ? 0.24 : 0, ease: CODEX_EASE }}
        >
          {tab === "codex" ? (
            <CodexFxStage initialAbility={initialAbility} onSimulate={openSimulator} />
          ) : tab === "library" ? (
            <FxLibrary initialAbility={initialAbility} onSimulate={openSimulator} />
          ) : tab === "chains" ? (
            <FxChains onSimulate={openSimulator} />
          ) : (
            <FxSimulator initialKey={simKey} />
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

export function AbilityFxPanel({ initialAbility }: { initialAbility?: string | undefined }) {
  const existingCtx = useOptionalAbilityContext();
  if (existingCtx) {
    return <AbilityFxPanelBody initialAbility={initialAbility} />;
  }
  return (
    <AbilityProvider initialAbility={initialAbility}>
      <AbilityFxPanelBody initialAbility={initialAbility} />
    </AbilityProvider>
  );
}
