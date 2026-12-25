import { memo, useState } from "react";
import { Box, Image as ImageIcon, Pencil, Trash2, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SeasonalWeaponWielder } from "@/lib/artifacts";
import type { UiStyle } from "@/lib/ui-style";
import { artFor, artUrl } from "@/lib/arsenal-art";
import { ArsenalEmblem } from "@/components/arsenal-emblem";
import { GlbModelViewer } from "@/components/lazy-three";
import { useIsManga } from "@/hooks/use-ui-mode";
import { MotionCard } from "@/components/app-motion";
import { ArtFrame, CAT, Details, FormTabs, type Artifact } from "@/components/arsenal-parts";

export const ArtifactCard = memo(function ArtifactCard({
  a,
  style,
  motion,
  staff,
  canDelete = false,
  seasonalWielders,
  onEdit,
  onDelete,
  onOpen,
}: {
  a: Artifact;
  style: UiStyle;
  motion: boolean;
  staff: boolean;
  canDelete?: boolean;
  seasonalWielders?: SeasonalWeaponWielder[] | undefined;
  onEdit: () => void;
  onDelete: () => void;
  onOpen: () => void;
}) {
  const isManga = useIsManga();
  const art = artFor(a.name, a.weapon_type, a.category);
  const [i, setI] = useState(0);
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const form = art.forms[Math.min(i, art.forms.length - 1)] ?? art.forms[0]!;
  const nexus = !isManga && style === "nexus";
  const modelUrl = a.model_3d_url?.trim() || null;
  const showing3d = viewMode === "3d" && !!modelUrl;
  const fallbackImg = artUrl(form.art) ?? null;

  return (
    <MotionCard
      as="article"
      interactive={motion && style !== "minimal"}
      className={
        isManga
          ? "manga-panel manga-panel-hover grid content-start gap-2.5 border-[3px] border-foreground bg-card p-3.5"
          : `grid content-start gap-2 border p-3 ${nexus ? "rounded-2xl border-accent/30 bg-card/90" : style === "minimal" ? "rounded-lg border-border bg-card" : "rounded-2xl border-border bg-card/85"}`
      }
      style={nexus ? { boxShadow: `0 0 18px hsl(${art.hue} 80% 50% / .16)` } : undefined}
    >
      <div className="relative">
        {showing3d && modelUrl ? (
          <div
            className={`relative aspect-[4/5] overflow-hidden ${isManga ? "rounded-none border-2 border-foreground bg-background" : `${nexus ? "rounded-xl" : "rounded-lg"} bg-background`}`}
          >
            <GlbModelViewer
              url={modelUrl}
              alt={a.name}
              name={a.name}
              description={[a.how_it_works, a.lore, a.materials, a.colors, form.note]
                .filter(Boolean)
                .join(" ")}
              tags={[
                a.category,
                a.weapon_type,
                ...(a.wielders ?? []),
                a.curse_level > 0 ? "cursed" : null,
              ]}
              fallbackImageUrl={fallbackImg}
              accentColor={isManga ? "#b91c1c" : `hsl(${art.hue}, 85%, 60%)`}
              compact
              onFallbackTo2d={() => setViewMode("2d")}
            />
            {nexus && (
              <button
                type="button"
                onClick={onOpen}
                aria-label={`Open ${a.name}`}
                className="absolute right-2 top-2 z-20 rounded-full bg-black/60 p-1 text-foreground/80 hover:text-white"
              >
                <Maximize2 className="size-3.5" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={nexus ? onOpen : undefined}
            className={`relative block w-full text-left ${nexus ? "cursor-zoom-in" : "cursor-default"}`}
            aria-label={nexus ? `Open ${a.name}` : undefined}
          >
            <ArtFrame art={art} form={form} style={style} motion={motion} />
            {nexus && <Maximize2 className="absolute right-2 top-2 size-4 text-foreground/70" />}
            {viewMode === "3d" && !modelUrl && (
              <span
                className={`pointer-events-none absolute inset-x-2 bottom-2 z-20 px-2 py-1 text-center text-[10px] ${
                  isManga
                    ? "border-2 border-foreground bg-card font-mono font-bold uppercase text-foreground"
                    : "rounded-md border border-white/15 bg-[#060a14]/92 text-zinc-200"
                }`}
              >
                No 3D model uploaded — showing 2D
              </span>
            )}
          </button>
        )}

        <div
          role="group"
          aria-label={`View mode for ${a.name}`}
          className={
            isManga
              ? "absolute left-2 top-2 z-20 inline-flex items-center border-2 border-foreground bg-card p-0.5 font-mono text-[10px] font-bold"
              : "absolute left-2 top-2 z-20 inline-flex items-center gap-0.5 rounded-full border border-white/20 bg-[#060a14]/90 p-0.5 text-[10px] font-semibold"
          }
        >
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            aria-pressed={viewMode === "2d"}
            className={
              isManga
                ? `inline-flex items-center gap-1 px-2 py-0.5 transition ${
                    viewMode === "2d"
                      ? "bg-foreground text-background"
                      : "text-foreground hover:bg-secondary"
                  }`
                : `inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                    viewMode === "2d"
                      ? "bg-accent text-accent-foreground"
                      : "text-zinc-300 hover:text-white"
                  }`
            }
          >
            <ImageIcon className="size-3" />
            2D
          </button>
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            aria-pressed={viewMode === "3d"}
            className={
              isManga
                ? `inline-flex items-center gap-1 px-2 py-0.5 transition ${
                    viewMode === "3d"
                      ? "bg-[#b91c1c] text-white"
                      : "text-foreground hover:bg-secondary"
                  }`
                : `inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                    viewMode === "3d"
                      ? "bg-accent text-accent-foreground"
                      : "text-zinc-300 hover:text-white"
                  }`
            }
          >
            <Box className="size-3" />
            3D
          </button>
        </div>
      </div>
      <div
        className={`flex items-start gap-2 ${isManga ? "border-b-2 border-foreground/20 pb-2" : ""}`}
      >
        <ArsenalEmblem
          glyph={art.glyph}
          hue={art.hue}
          nexus={nexus}
          animate={motion && !isManga}
          className={nexus ? "size-11 shrink-0" : "size-9 shrink-0"}
        />
        <div className="min-w-0 flex-1">
          <p
            className={
              isManga
                ? "font-mono text-[10px] font-bold uppercase tracking-widest text-[#b91c1c] dark:text-[#fca5a5]"
                : "text-[11px] uppercase tracking-widest text-accent"
            }
          >
            {CAT[a.category] ?? a.category}
            {a.weapon_type ? ` · ${a.weapon_type}` : ""}
          </p>
          <p
            className={
              isManga
                ? "font-display text-xl uppercase tracking-wide text-foreground"
                : "text-base font-semibold leading-tight text-foreground"
            }
          >
            {a.name}
          </p>
        </div>
        {(staff || canDelete) && (
          <div className="flex shrink-0">
            {staff && (
              <Button size="icon" variant="ghost" aria-label="Edit" onClick={onEdit}>
                <Pencil className="size-4" />
              </Button>
            )}
            {canDelete && (
              <Button size="icon" variant="ghost" aria-label="Delete" onClick={onDelete}>
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
      <FormTabs art={art} i={i} set={setI} />
      {(isManga || style !== "nexus") && (
        <Details a={a} form={form} seasonalWielders={seasonalWielders} />
      )}
      {nexus && <p className="line-clamp-2 text-sm text-muted-foreground">{a.how_it_works}</p>}
    </MotionCard>
  );
});
