/**
 * Real-time cross-tab, cross-UI, and Codex iframe sync layer.
 * Uses BroadcastChannel for instant zero-drift updates across same-origin tabs
 * and embedded/standalone Codex views, with localStorage events as a fallback.
 */
export type SyncTopic = "cards" | "edits" | "entities" | "abilities" | "settings" | "all";

export const SYNC_CHANNEL_NAME = "scu-realtime-sync-v1";
export const SYNC_STORAGE_KEY = "scu-shared-sync-v1";
export const CODEX_CARDS_LOCAL_KEY = "scu-codex-cards";

export interface SyncMessage {
  topic: SyncTopic;
  ts: number;
  payload?: unknown;
}

const VALID_TOPICS = new Set<SyncTopic>([
  "cards",
  "edits",
  "entities",
  "abilities",
  "settings",
  "all",
]);

function parseTopic(raw: unknown): SyncTopic | null {
  if (typeof raw !== "string") return null;
  const head = raw.split(":")[0] as SyncTopic;
  return VALID_TOPICS.has(head) ? head : null;
}

function getSharedChannel(): BroadcastChannel | null {
  try {
    if (typeof window === "undefined" || typeof window.BroadcastChannel === "undefined") {
      return null;
    }
    return new window.BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch {
    return null;
  }
}

/** Notify every open React tab, embedded Codex iframe, and standalone Codex view immediately. */
export function broadcastSync(topic: SyncTopic, payload?: unknown): void {
  if (typeof window === "undefined") return;
  const ts = Date.now();
  const msg: SyncMessage = payload === undefined ? { topic, ts } : { topic, ts, payload };

  // BroadcastChannel delivers to other tabs/iframes on the same origin immediately.
  const ch = getSharedChannel();
  if (ch) {
    try {
      ch.postMessage(msg);
    } catch {
      /* ignore closed channel or uncloneable payload */
    } finally {
      try {
        ch.close();
      } catch {
        /* ignore */
      }
    }
  }

  // localStorage event acts as a reliable fallback when BroadcastChannel is unavailable.
  try {
    window.localStorage.setItem(SYNC_STORAGE_KEY, `${topic}:${ts}`);
  } catch {
    /* storage optional */
  }
}

/** Subscribe to real-time sync messages from other tabs, iframes, or standalone Codex. */
export function subscribeSync(handler: (topic: SyncTopic, msg?: SyncMessage) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let lastSeen = "";

  const emit = (topic: SyncTopic, msg: SyncMessage) => {
    const key = `${topic}:${msg.ts}`;
    if (key === lastSeen) return;
    lastSeen = key;
    handler(topic, msg);
  };

  const ch = getSharedChannel();
  const onMessage = (ev: MessageEvent) => {
    const data = ev.data as Partial<SyncMessage> | null | undefined;
    if (!data || typeof data !== "object") return;
    const topic = parseTopic(data.topic);
    if (!topic) return;
    const ts = typeof data.ts === "number" && Number.isFinite(data.ts) ? data.ts : Date.now();
    emit(topic, data.payload === undefined ? { topic, ts } : { topic, ts, payload: data.payload });
  };
  if (ch) ch.addEventListener("message", onMessage);

  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== SYNC_STORAGE_KEY || !ev.newValue) return;
    const parts = ev.newValue.split(":");
    const topic = parseTopic(parts[0]);
    if (!topic) return;
    const parsedTs = Number(parts[1]);
    const ts = Number.isFinite(parsedTs) ? parsedTs : Date.now();
    emit(topic, { topic, ts });
  };
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("storage", onStorage);
    if (ch) {
      ch.removeEventListener("message", onMessage);
      try {
        ch.close();
      } catch {
        /* ignore */
      }
    }
  };
}
