import { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pin,
  PinOff,
  Share2,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useUIFeedback } from "@/hooks/use-ui-feedback";
import { StatusTooltip } from "@/components/status-tooltip";
import { MotionPresence } from "@/components/app-motion";
import type { LoreItem, LoreTab } from "@/components/LoreExplorer";
import {
  LORE_CATEGORY_OPTIONS,
  LORE_TIER_OPTIONS,
  resolveItemCategory,
  resolveItemTier,
} from "@/components/LoreExplorer";
import { abilityDef } from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  partitionByAbilitySector,
} from "@/lib/ability-branch";

export interface LoreDetailOrigin {
  dx: number;
  dy: number;
}

export interface LoreExplorerDetailProps {
  item: LoreItem | null;
  itemKey: string | null;
  tab: LoreTab;
  origin: LoreDetailOrigin | null;
  direction: number;
  canGoPrev: boolean;
  canGoNext: boolean;
  isBookmarked: boolean;
  isPinned: boolean;
  isSpeaking: boolean;
  allowFullDossierLink: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleBookmark: (itemKey: string, item: LoreItem) => void;
  onTogglePin: (itemKey: string, item: LoreItem) => void;
  onToggleSpeak: (itemKey: string, item: LoreItem) => void;
  onShare: (itemKey: string, item: LoreItem) => void;
  onUpdateProperty: (itemKey: string, patch: Partial<LoreItem>) => void;
}

const SHEET_SPRING = {
  type: "spring" as const,
  stiffness: 340,
  damping: 29,
  mass: 0.78,
};

const SHEET_EXIT_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 34,
  mass: 0.7,
};

const SLIDE_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 30,
  mass: 0.72,
};

const CONTENT_STAGGER_SPRING = {
  type: "spring" as const,
  stiffness: 310,
  damping: 26,
  mass: 0.75,
};

function MetaPill({ label, value }: { label: string; value: string | number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-700/80 bg-gray-900/85 px-2.5 py-1 text-xs text-gray-200">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </span>
      <span className="font-medium text-gray-100">{value}</span>
    </span>
  );
}

/**
 * Character & lore entry detail sheet launched from the Lore Explorer grid.
 * Uses origin-aware Framer Motion spring physics and subtle Web Audio cues,
 * while bypassing motion/audio automatically in Minimal mode.
 */
export function LoreExplorerDetail({
  item,
  itemKey,
  tab,
  origin,
  direction,
  canGoPrev,
  canGoNext,
  isBookmarked,
  isPinned,
  isSpeaking,
  allowFullDossierLink,
  onClose,
  onPrev,
  onNext,
  onToggleBookmark,
  onTogglePin,
  onToggleSpeak,
  onShare,
  onUpdateProperty,
}: LoreExplorerDetailProps) {
  const { isMinimal, motionActive } = useAppMotion();
  const { triggerClick } = useUIFeedback();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const currentTier = item ? resolveItemTier(item) : "Unranked";
  const currentCategory = item ? resolveItemCategory(item) : "Unclassified";

  const tierChoices = useMemo(
    () => Array.from(new Set([...LORE_TIER_OPTIONS, currentTier])),
    [currentTier],
  );
  const categoryChoices = useMemo(
    () => Array.from(new Set([...LORE_CATEGORY_OPTIONS, currentCategory])),
    [currentCategory],
  );

  useEffect(() => {
    if (!item) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");

      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (isFormField) return;
      if (e.key === "ArrowLeft" && canGoPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && canGoNext) {
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [item, canGoPrev, canGoNext, onClose, onPrev, onNext]);

  const dx = origin?.dx ?? 0;
  const dy = origin?.dy ?? 28;
  const displayName = item ? item.name || item.event_name || item.title || "Unnamed" : "";
  const fullBody = item ? item.bio || item.description || item.lore || "" : "";
  const fullDossierHref =
    allowFullDossierLink && tab === "characters" && item?.id
      ? `/character?e=${encodeURIComponent(item.id)}`
      : null;

  const content =
    item && itemKey ? (
      <div className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-gray-600/80 bg-gray-900/95 text-white shadow-[0_28px_90px_rgba(0,0,0,0.72)] backdrop-blur-xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-800 bg-gray-950/75 px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-[11px] font-semibold uppercase tracking-[0.2em] text-red-400">
              {tab === "characters"
                ? "Character Dossier"
                : tab === "organizations"
                  ? "Organization Record"
                  : "Chronicle Entry"}
            </span>
            {isPinned && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                Pinned
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {(canGoPrev || canGoNext) && (
              <div className="mr-1 flex items-center gap-1">
                <button
                  type="button"
                  disabled={!canGoPrev}
                  onClick={onPrev}
                  aria-label="Previous entry"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-700 bg-gray-900 text-gray-200 transition-colors hover:border-gray-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={onNext}
                  aria-label="Next entry"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-700 bg-gray-900 text-gray-200 transition-colors hover:border-gray-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-700 bg-gray-900 text-gray-300 transition-colors hover:border-red-400/70 hover:bg-red-950/50 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable body with smooth spring slide on prev/next */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <MotionPresence mode="wait" initial={false}>
            {motionActive ? (
              <motion.div
                key={itemKey}
                initial={{ opacity: 0, x: direction === 0 ? 0 : direction > 0 ? 34 : -34 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction === 0 ? 0 : direction > 0 ? -24 : 24 }}
                transition={SLIDE_SPRING}
                className="grid gap-5"
              >
                <DetailInner
                  item={item}
                  itemKey={itemKey}
                  displayName={displayName}
                  fullBody={fullBody}
                  currentTier={currentTier}
                  currentCategory={currentCategory}
                  tierChoices={tierChoices}
                  categoryChoices={categoryChoices}
                  motionActive
                  onUpdateProperty={onUpdateProperty}
                />
              </motion.div>
            ) : (
              <div key={itemKey} className="grid gap-5">
                <DetailInner
                  item={item}
                  itemKey={itemKey}
                  displayName={displayName}
                  fullBody={fullBody}
                  currentTier={currentTier}
                  currentCategory={currentCategory}
                  tierChoices={tierChoices}
                  categoryChoices={categoryChoices}
                  motionActive={false}
                  onUpdateProperty={onUpdateProperty}
                />
              </div>
            )}
          </MotionPresence>
        </div>

        {/* Action footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-800 bg-gray-950/75 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(itemKey, item)}
              aria-pressed={isBookmarked}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isBookmarked
                  ? "border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                  : "border-gray-700 bg-gray-900 text-gray-200 hover:border-amber-400/50 hover:text-amber-200"
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${isBookmarked ? "fill-amber-300" : ""}`}
                aria-hidden="true"
              />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
            </button>

            <button
              type="button"
              onClick={() => onTogglePin(itemKey, item)}
              aria-pressed={isPinned}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isPinned
                  ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                  : "border-gray-700 bg-gray-900 text-gray-200 hover:border-emerald-400/50 hover:text-emerald-200"
              }`}
            >
              {isPinned ? (
                <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isPinned ? "Unpin" : "Pin"}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSpeak(itemKey, item)}
              aria-pressed={isSpeaking}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isSpeaking
                  ? "border-sky-400 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30"
                  : "border-gray-700 bg-gray-900 text-gray-200 hover:border-sky-400/50 hover:text-sky-200"
              }`}
            >
              {isSpeaking ? (
                <Square className="h-3 w-3 fill-sky-300 text-sky-300" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              )}
              <span>{isSpeaking ? "Stop" : "Listen"}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(itemKey, item)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-900 px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-sky-400/50 hover:text-sky-200"
            >
              <Share2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>

          {fullDossierHref && (
            <a
              href={fullDossierHref}
              onClick={(e) => triggerClick(e)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-red-500"
            >
              <span>Full Dossier</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    ) : null;

  return (
    <MotionPresence>
      {item && itemKey && (
        <div
          key="lore-explorer-detail-portal"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${displayName}`}
          data-lore-detail-view="true"
          data-motion-state={motionActive ? "active" : isMinimal ? "minimal-off" : "paused"}
          className="fixed inset-0 z-[105] flex items-center justify-center p-3 sm:p-6"
        >
          {/* Backdrop */}
          {motionActive ? (
            <motion.button
              type="button"
              aria-label="Close detail backdrop"
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
          ) : (
            <button
              type="button"
              aria-label="Close detail backdrop"
              onClick={onClose}
              className="fixed inset-0 bg-black/75"
            />
          )}

          {/* Panel with origin-aware spring physics */}
          {motionActive ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.88, x: dx, y: dy }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{
                opacity: 0,
                scale: 0.92,
                x: dx * 0.65,
                y: dy * 0.65,
                transition: SHEET_EXIT_SPRING,
              }}
              transition={SHEET_SPRING}
              className="relative z-10 w-full max-w-2xl"
            >
              {content}
            </motion.div>
          ) : (
            <div className="relative z-10 w-full max-w-2xl">{content}</div>
          )}
        </div>
      )}
    </MotionPresence>
  );
}

interface DetailInnerProps {
  item: LoreItem;
  itemKey: string;
  displayName: string;
  fullBody: string;
  currentTier: string;
  currentCategory: string;
  tierChoices: string[];
  categoryChoices: string[];
  motionActive: boolean;
  onUpdateProperty: (itemKey: string, patch: Partial<LoreItem>) => void;
}

function DetailInner({
  item,
  itemKey,
  displayName,
  fullBody,
  currentTier,
  currentCategory,
  tierChoices,
  categoryChoices,
  motionActive,
  onUpdateProperty,
}: DetailInnerProps) {
  const headerNode = (
    <div className="flex flex-wrap items-start gap-4">
      {item.image_url && (
        <img
          src={item.image_url}
          alt={displayName}
          width={96}
          height={96}
          loading="eager"
          referrerPolicy="no-referrer"
          className="h-24 w-24 shrink-0 rounded-xl border border-gray-700 bg-gray-950 object-cover object-top shadow-lg"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-bold tracking-wide text-red-400 sm:text-3xl">
            {displayName}
          </h2>
          <StatusTooltip label={currentTier}>
            <span className="rounded bg-red-900/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-red-200">
              {currentTier}
            </span>
          </StatusTooltip>
        </div>
        {item.alias && <p className="mt-1 text-sm text-gray-300">{item.alias}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.category && <MetaPill label="Category" value={item.category} />}
          {item.faction && item.faction !== item.category && (
            <MetaPill label="Faction" value={item.faction} />
          )}
          {item.role && <MetaPill label="Role" value={item.role} />}
          {item.status && <MetaPill label="Status" value={item.status} />}
          {item.era && <MetaPill label="Era" value={item.era} />}
          {item.series && <MetaPill label="Series" value={item.series} />}
          {item.year && <MetaPill label="Year" value={item.year} />}
        </div>
      </div>
    </div>
  );

  const bodyNode = (
    <div className="grid gap-4">
      {fullBody ? (
        <div className="rounded-xl border border-gray-800 bg-gray-950/60 p-4">
          <p className="whitespace-pre-line text-sm leading-relaxed text-gray-200">{fullBody}</p>
        </div>
      ) : (
        <p className="text-sm text-gray-400">No archive summary recorded yet.</p>
      )}

      {item.combat_style && (
        <div className="rounded-xl border border-gray-800/80 bg-gray-950/40 px-4 py-3 text-sm text-gray-300">
          <span className="mr-2 text-[10px] font-semibold uppercase tracking-widest text-red-400">
            Combat Style
          </span>
          {item.combat_style}
        </div>
      )}

      {item.abilities &&
        item.abilities.length > 0 &&
        (() => {
          const grouped = partitionByAbilitySector(item.abilities, (ab) => abilityDef(ab));
          return (
            <div className="grid gap-3">
              {ABILITY_SECTOR_ORDER.map((sec) => {
                const list = grouped[sec];
                if (!list.length) return null;
                return (
                  <div key={sec} data-sector={sec}>
                    <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                      {ABILITY_SECTOR_LABELS[sec]}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((ab) => (
                        <span
                          key={ab}
                          className="rounded-full border border-red-500/35 bg-red-950/35 px-2.5 py-1 text-xs font-medium text-red-100"
                        >
                          {ab}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
    </div>
  );

  const controlsNode = (
    <div className="grid grid-cols-1 gap-3 border-t border-gray-800 pt-4 text-xs sm:grid-cols-2">
      <label className="flex flex-col gap-1 text-gray-400">
        <span className="uppercase tracking-wider">Tier</span>
        <select
          aria-label={`Detail tier for ${displayName}`}
          value={currentTier}
          onChange={(e) => onUpdateProperty(itemKey, { tier: e.target.value })}
          className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
        >
          {tierChoices.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-gray-400">
        <span className="uppercase tracking-wider">Category</span>
        <select
          aria-label={`Detail category for ${displayName}`}
          value={currentCategory}
          onChange={(e) => onUpdateProperty(itemKey, { category: e.target.value })}
          className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
        >
          {categoryChoices.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  if (!motionActive) {
    return (
      <>
        {headerNode}
        {bodyNode}
        {controlsNode}
      </>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CONTENT_STAGGER_SPRING, delay: 0.03 }}
      >
        {headerNode}
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CONTENT_STAGGER_SPRING, delay: 0.07 }}
      >
        {bodyNode}
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CONTENT_STAGGER_SPRING, delay: 0.11 }}
      >
        {controlsNode}
      </motion.div>
    </>
  );
}
