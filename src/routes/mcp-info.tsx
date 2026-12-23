import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/mcp-info")({
  head: () => ({
    meta: [
      { title: "SCU Archive MCP Information" },
      {
        name: "description",
        content: "Information about the SCU Archive Model Context Protocol connection.",
      },
      { property: "og:title", content: "SCU Archive MCP Information" },
      {
        property: "og:description",
        content: "Information about the SCU Archive Model Context Protocol connection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: McpPage,
});

function McpPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-28 sm:px-6">
      <div className="glass rounded-2xl p-6">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">API</p>
        <h1 className="mt-2 text-3xl font-semibold">SCU Archive MCP</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The Model Context Protocol connection for reading archive characters, organizations, and
          timeline records. Configure authentication secrets to enable remote MCP clients.
        </p>
      </div>
    </main>
  );
}
