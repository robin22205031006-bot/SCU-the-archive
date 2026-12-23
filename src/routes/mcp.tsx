import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/mcp")({
  head: () => ({
    meta: [
      { title: "MCP Endpoint — SCU Archive" },
      { name: "description", content: "SCU Archive Model Context Protocol endpoint." },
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
          The Model Context Protocol endpoint for reading archive characters, organizations, and
          timeline records. Configure authentication secrets to enable remote MCP clients.
        </p>
      </div>
    </main>
  );
}
