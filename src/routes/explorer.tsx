import { createFileRoute } from "@tanstack/react-router";
import { LoreExplorer } from "@/components/LoreExplorer";
import { useIsManga } from "@/hooks/use-ui-mode";

// No fallback cards: invented sample characters contradicted canon when the archive was empty.

export const Route = createFileRoute("/explorer")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Lore Explorer — Sentinels Cinematic Universe" },
      {
        name: "description",
        content:
          "Browse Sentinels Cinematic Universe characters, factions, and timeline entries with quick bookmarks, sharing, and pinned access.",
      },
      { property: "og:title", content: "Lore Explorer — Sentinels Cinematic Universe" },
      {
        property: "og:description",
        content:
          "Browse Sentinels Cinematic Universe lore cards with long-press bookmark, share, and pin actions.",
      },
    ],
  }),
  component: ExplorerRoute,
});

function ExplorerRoute() {
  const isManga = useIsManga();
  return (
    <div className={isManga ? "pt-2 pb-16" : "pt-24 pb-16 sm:pt-28"}>
      <LoreExplorer />
    </div>
  );
}
