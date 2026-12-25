import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOptionalAuth } from "@/context/AuthContext";
import { invalidateArchive } from "@/lib/archive-sync";
import { hydrateAbilityRegistry } from "@/hooks/use-ability-registry";
import { subscribeSync } from "@/lib/realtime-sync";
import { codexCardsQuery, sanitizeCodexCards } from "@/lib/codex-cards";

/**
 * Live sync for every UI style: any story write (this app in any style, the Codex host, another
 * device, or an external tool writing to the database) reaches open pages. Supabase Realtime
 * sends row changes for the story tables (published by migration 0018, filtered by the same RLS
 * read rules), and each burst refreshes the shared archive queries once. Signed-in only.
 */
export const REALTIME_STORY_TABLES = [
  "entities",
  "character_abilities",
  "entity_relations",
  "character_relationships",
  "entity_memberships",
  "series",
  "series_characters",
  "timeline_events",
  "lore_notes",
  "map_locations",
  "artifacts",
  "app_settings",
] as const;

export function ArchiveRealtime() {
  const qc = useQueryClient();
  const userId = useOptionalAuth()?.user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let needsAbilityRefresh = false;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (needsAbilityRefresh) {
          needsAbilityRefresh = false;
          void hydrateAbilityRegistry(true);
        }
        void invalidateArchive(qc);
      }, 1200);
    };
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase.channel(`story-sync-${userId}`);
      for (const table of REALTIME_STORY_TABLES)
        channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
          if (table === "app_settings") needsAbilityRefresh = true;
          refresh();
        });
      channel.subscribe();
    } catch {
      channel = null; // realtime unavailable: query invalidation after local writes still works
    }
    const unsubscribeSync = subscribeSync((topic, msg) => {
      if (topic === "cards" && msg?.payload) {
        qc.setQueryData(codexCardsQuery.queryKey, sanitizeCodexCards(msg.payload));
      }
      if (topic === "cards" || topic === "settings" || topic === "abilities" || topic === "all") {
        needsAbilityRefresh = true;
      }
      refresh();
    });
    return () => {
      unsubscribeSync();
      clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [qc, userId]);
  return null;
}
