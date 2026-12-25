/**
 * Shortest canon bond path finder ("How are they connected?") using BFS across
 * real database relations plus parsed dossier relationship links.
 */
import type { Entity } from "@/lib/entities";
import {
  createCharacterResolver,
  linkStoryText,
  readStoryDossier,
  relationshipLinks,
} from "@/lib/story-dossier";

export interface RelationEdgeInput {
  source_id: string;
  target_id: string;
  label?: string | null;
  relation_type?: string | null;
}

export interface ConnectionPathStep {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  reason: string;
}

export interface ConnectionPathResult {
  found: boolean;
  degrees: number;
  nodes: Array<{ id: string; name: string }>;
  steps: ConnectionPathStep[];
}

interface AdjEdge {
  to: string;
  reason: string;
}

/** Finds the shortest undirected connection path between two characters (max depth 5). */
export function findRelationshipPath(
  startId: string,
  endId: string,
  chars: readonly Entity[],
  dbRelations: readonly RelationEdgeInput[] = [],
  maxDepth = 5,
): ConnectionPathResult {
  const byId = new Map<string, Entity>();
  for (const c of chars) byId.set(c.id, c);

  if (!startId || !endId || !byId.has(startId) || !byId.has(endId)) {
    return { found: false, degrees: -1, nodes: [], steps: [] };
  }
  if (startId === endId) {
    const self = byId.get(startId)!;
    return { found: true, degrees: 0, nodes: [{ id: self.id, name: self.name }], steps: [] };
  }

  const adj = new Map<string, AdjEdge[]>();
  const addEdge = (a: string, b: string, reason: string) => {
    if (a === b || !byId.has(a) || !byId.has(b)) return;
    const listA = adj.get(a) ?? [];
    if (!listA.some((e) => e.to === b)) listA.push({ to: b, reason });
    adj.set(a, listA);

    const listB = adj.get(b) ?? [];
    if (!listB.some((e) => e.to === a)) listB.push({ to: a, reason });
    adj.set(b, listB);
  };

  // 1. Persisted relations from entity_relations
  for (const r of dbRelations) {
    const label = (r.label || r.relation_type || "linked").trim();
    addEdge(r.source_id, r.target_id, label);
  }

  // 2. Canon dossier relationship links across visible spoiler-safe characters
  const resolve = createCharacterResolver(chars);
  for (const c of chars) {
    const dossier = readStoryDossier(c);
    if (!dossier) continue;
    const relSec = dossier.sections.find((s) => s.key === "relationships");
    if (relSec) {
      const segLists = relationshipLinks(relSec, resolve, c.id);
      segLists.forEach((segs) => {
        for (const seg of segs) {
          if (seg.target && seg.target.id !== c.id) {
            addEdge(c.id, seg.target.id, "dossier bond");
          }
        }
      });
    }
    if (dossier.summary) {
      for (const seg of linkStoryText(dossier.summary, resolve, c.id)) {
        if (seg.target && seg.target.id !== c.id) {
          addEdge(c.id, seg.target.id, "named in dossier");
        }
      }
    }
  }

  // BFS for shortest path
  const queue: Array<{ id: string; depth: number }> = [{ id: startId, depth: 0 }];
  const visited = new Set<string>([startId]);
  const prev = new Map<string, { from: string; reason: string }>();

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth >= maxDepth) continue;
    for (const edge of adj.get(cur.id) ?? []) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      prev.set(edge.to, { from: cur.id, reason: edge.reason });
      if (edge.to === endId) {
        const nodes: Array<{ id: string; name: string }> = [];
        const steps: ConnectionPathStep[] = [];
        let cursor = endId;
        while (cursor !== startId) {
          const p = prev.get(cursor)!;
          const toEnt = byId.get(cursor)!;
          const fromEnt = byId.get(p.from)!;
          nodes.unshift({ id: toEnt.id, name: toEnt.name });
          steps.unshift({
            fromId: fromEnt.id,
            fromName: fromEnt.name,
            toId: toEnt.id,
            toName: toEnt.name,
            reason: p.reason,
          });
          cursor = p.from;
        }
        const startEnt = byId.get(startId)!;
        nodes.unshift({ id: startEnt.id, name: startEnt.name });
        return { found: true, degrees: steps.length, nodes, steps };
      }
      queue.push({ id: edge.to, depth: cur.depth + 1 });
    }
  }

  return { found: false, degrees: -1, nodes: [], steps: [] };
}
