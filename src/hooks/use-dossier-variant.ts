import { useIsManga, useIsMinimal } from "@/hooks/use-ui-mode";
import { useUiStyle } from "@/lib/ui-style";
import type { DossierVariant } from "@/components/story-dossier-panel";

/** Which look the shared story-dossier blocks take in the active UI style. */
export function useDossierVariant(): DossierVariant {
  const manga = useIsManga();
  const minimal = useIsMinimal();
  const style = useUiStyle();
  if (manga) return "manga";
  if (minimal || style === "minimal") return "minimal";
  if (style === "nexus") return "nexus";
  return "classic";
}
