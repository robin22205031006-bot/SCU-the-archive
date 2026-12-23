import { createFileRoute } from "@tanstack/react-router";
import { LoreExplorer } from "@/components/LoreExplorer";

export const Route = createFileRoute("/explorer")({
  head: () => ({
    meta: [
      { title: "Lore Explorer — SCU Archive" },
      { name: "description", content: "Explore characters, abilities, and lore in the SCU." },
    ],
  }),
  component: ExplorerRoute,
});

function ExplorerRoute() {
  return <LoreExplorer />;
}
