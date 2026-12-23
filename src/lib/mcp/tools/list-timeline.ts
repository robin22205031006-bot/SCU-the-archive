import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";
import { mergeTimelineWithCodex, type CodexStoryEdits } from "../../story-dataset";
import { applySealToTimeline, computeSeal, sanitizeSpoilerSettings } from "../../spoiler-settings";

export default defineTool({
  name: "list_timeline",
  title: "List timeline",
  description: "List SCU timeline events in chronological order.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_a, ctx) => {
    const sb = supabaseForUser(ctx);
    const [{ data, error }, { data: settings }, { data: seriesList }] = await Promise.all([
      sb.from("timeline_events").select("*").order("sort_order").limit(500),
      sb.from("app_settings").select("key, value").in("key", ["codex_edits", "spoiler_mask"]),
      sb.from("series").select("title, description, season_names, season_count"),
    ]);
    if (error) throw new ToolError(error.message);
    const rawEdits = (settings ?? []).find((r) => r.key === "codex_edits")?.value;
    const edits =
      rawEdits && typeof rawEdits === "object" && !Array.isArray(rawEdits)
        ? (rawEdits as CodexStoryEdits)
        : null;
    const rawSpoiler = (settings ?? []).find((r) => r.key === "spoiler_mask")?.value;
    const spoiler = sanitizeSpoilerSettings(rawSpoiler ?? null);
    const seal = spoiler.seal ? computeSeal(spoiler.seal, edits) : null;
    const merged = applySealToTimeline(
      mergeTimelineWithCodex(data ?? [], edits, seriesList ?? []),
      seal,
    );
    const events = merged.map((e) => ({
      id: e.id,
      title: e.title,
      era: e.era,
      series: e.series,
      description: e.description,
    }));
    return {
      content: [
        {
          type: "text",
          text:
            events.map((e) => `${e.era ? e.era + " — " : ""}${e.title}`).join("\n") || "No events.",
        },
      ],
      structuredContent: { events },
    };
  },
});
