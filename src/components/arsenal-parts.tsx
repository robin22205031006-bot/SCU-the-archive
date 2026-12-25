import { Link } from "@tanstack/react-router";
import type { Tables } from "@/integrations/supabase/types";
import type { SeasonalWeaponWielder } from "@/lib/artifacts";
import type { UiStyle } from "@/lib/ui-style";
import { artUrl, type ArsenalForm, type ArsenalArt } from "@/lib/arsenal-art";
import { ArsenalFx } from "@/components/arsenal-fx";
import { ArsenalEmblem } from "@/components/arsenal-emblem";
import { useIsManga } from "@/hooks/use-ui-mode";

export type Artifact = Tables<"artifacts">;

export const CAT: Record<string, string> = {
  weapon: "Weapon",
  cursed_weapon: "Cursed weapon",
  cosmic_object: "Cosmic object",
  relic: "Relic",
  serum_tech: "Tech, suits & serum",
  other: "Other",
};

/** Reference art with its FX overlay; items without art get a dark render with a large emblem. */
export function ArtFrame({
  art,
  form,
  style,
  motion,
  big = false,
}: {
  art: ArsenalArt;
  form: ArsenalForm;
  style: UiStyle;
  motion: boolean;
  big?: boolean;
}) {
  const isManga = useIsManga();
  const url = artUrl(form.art);
  const nexus = !isManga && style === "nexus";
  const pos = form.crop === "left" ? "22% 50%" : form.crop === "right" ? "78% 50%" : "50% 40%";
  return (
    <div
      className={`relative overflow-hidden ${big ? "h-full" : "aspect-[4/5]"} ${
        isManga
          ? "manga-halftone rounded-none border-2 border-foreground bg-secondary"
          : `${nexus ? "rounded-xl" : "rounded-lg"} bg-background`
      }`}
    >
      <div
        key={form.label}
        className={`absolute inset-0 ${nexus && motion ? "arsenal-morph" : ""}`}
      >
        {url ? (
          <img
            src={url}
            alt={form.label}
            loading="lazy"
            decoding="async"
            className={`h-full w-full ${big ? "object-contain" : "object-cover"} ${
              isManga ? "manga-portrait-ink" : ""
            } ${motion && style !== "minimal" && !isManga ? "arsenal-drift" : ""}`}
            style={{
              height: "100%",
              width: "100%",
              objectPosition: big && !form.crop ? undefined : pos,
              transform:
                form.crop && big
                  ? `scale(1.6) translateX(${form.crop === "left" ? "18%" : "-18%"})`
                  : undefined,
            }}
          />
        ) : (
          <div
            className={`grid h-full w-full place-items-center ${isManga ? "manga-halftone bg-secondary" : ""}`}
            style={
              isManga
                ? undefined
                : {
                    background: `radial-gradient(circle at 50% 45%, hsl(${art.hue} 70% 22%), hsl(${art.hue} 40% 6%) 70%)`,
                  }
            }
          >
            <ArsenalEmblem
              glyph={art.glyph}
              hue={art.hue}
              nexus={nexus}
              animate={motion && !isManga}
              className="size-2/5"
            />
          </div>
        )}
      </div>
      {style !== "minimal" && !isManga && (
        <ArsenalFx
          layers={form.fx}
          animate={motion}
          density={nexus ? (big ? 1.4 : 1) : 0.55}
          fps={nexus ? 24 : 18}
        />
      )}
      {nexus && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ boxShadow: `inset 0 0 60px hsl(${art.hue} 80% 50% / .35)` }}
        />
      )}
    </div>
  );
}

export function FormTabs({
  art,
  i,
  set,
}: {
  art: ArsenalArt;
  i: number;
  set: (n: number) => void;
}) {
  const isManga = useIsManga();
  if (art.forms.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {art.forms.map((f, n) => (
        <button
          key={f.label}
          onClick={(e) => {
            e.stopPropagation();
            set(n);
          }}
          className={
            isManga
              ? `border-2 border-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                  n === i
                    ? "bg-[#b91c1c] text-white border-[#b91c1c]"
                    : "bg-background text-foreground hover:bg-secondary"
                }`
              : `rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                  n === i
                    ? "border-accent bg-accent/20 text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`
          }
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

export function Details({
  a,
  form,
  seasonalWielders,
}: {
  a: Artifact;
  form: ArsenalForm;
  seasonalWielders?: SeasonalWeaponWielder[] | undefined;
}) {
  return (
    <>
      {a.curse_level > 0 && (
        <p className="text-xs text-destructive">Curse level {a.curse_level}/5</p>
      )}
      {form.note && (
        <p className="text-xs italic text-accent">
          {form.wielder ? `${form.wielder}: ` : ""}
          {form.note}
        </p>
      )}
      {a.how_it_works && <p className="text-sm text-foreground/90">{a.how_it_works}</p>}
      {a.lore && <p className="text-sm text-muted-foreground">{a.lore}</p>}
      <dl className="grid gap-1 text-xs text-muted-foreground">
        {a.wielders.length > 0 && (
          <div>
            <dt className="inline font-medium text-foreground">Wielders: </dt>
            <dd className="inline">{a.wielders.join(", ")}</dd>
          </div>
        )}
        {seasonalWielders && seasonalWielders.length > 0 && (
          <div>
            <dt className="inline font-medium text-foreground">Equipped in seasons: </dt>
            <dd className="inline-flex flex-wrap gap-1 align-middle">
              {seasonalWielders.map((w) => (
                <Link
                  key={w.entityId}
                  to="/character"
                  search={{ e: w.entityId }}
                  className="inline-flex items-center gap-1 rounded border border-border/70 bg-background/60 px-1.5 py-0.5 text-[11px] text-foreground hover:border-accent hover:text-accent"
                >
                  <span>{w.entityName}</span>
                  <span className="text-[10px] text-muted-foreground">({w.labels.join(", ")})</span>
                </Link>
              ))}
            </dd>
          </div>
        )}
        {a.materials && (
          <div>
            <dt className="inline font-medium text-foreground">Materials: </dt>
            <dd className="inline">{a.materials}</dd>
          </div>
        )}
        {a.colors && (
          <div>
            <dt className="inline font-medium text-foreground">Colors: </dt>
            <dd className="inline">{a.colors}</dd>
          </div>
        )}
      </dl>
    </>
  );
}
