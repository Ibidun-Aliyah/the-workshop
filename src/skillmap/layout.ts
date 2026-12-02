/**
 * Skill Map layout and status.
 * Columns = tracks. Within a column, a concept sits below its prerequisites
 * (its "depth" = the longest chain of prerequisites leading to it).
 */
import type { Concept, TrackId } from '@/content/schema';
import type { LessonProgress } from '@/state/types';

export type NodeStatus = 'done' | 'in-progress' | 'available' | 'locked' | 'soon';

export interface MapNode {
  concept: Concept;
  status: NodeStatus;
  col: number;
  row: number;
}

const TRACK_ORDER: TrackId[] = ['M', 'K', 'E', 'S', 'C', 'F', 'T'];

export function depths(concepts: Concept[]): Map<string, number> {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const memo = new Map<string, number>();
  const depth = (id: string, seen: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (seen.has(id)) return 0; // loop guard (the content tests forbid loops anyway)
    seen.add(id);
    const c = byId.get(id);
    const d = c && c.prerequisites.length ? 1 + Math.max(...c.prerequisites.map((p) => depth(p, seen))) : 0;
    memo.set(id, d);
    return d;
  };
  for (const c of concepts) depth(c.id, new Set());
  return memo;
}

export function conceptStatus(c: Concept, all: Concept[], lessons: Record<string, LessonProgress>): NodeStatus {
  if (!c.lessonId) return 'soon';
  const lp = lessons[c.lessonId];
  if (lp?.status === 'done') return 'done';
  if (lp?.status === 'in-progress') return 'in-progress';
  // Locked only by prerequisites that have a lesson she hasn't finished yet.
  const blocked = c.prerequisites.some((pid) => {
    const p = all.find((x) => x.id === pid);
    return p?.lessonId && lessons[p.lessonId]?.status !== 'done';
  });
  return blocked ? 'locked' : 'available';
}

export function layoutSkillMap(concepts: Concept[], lessons: Record<string, LessonProgress>): { nodes: MapNode[]; cols: TrackId[] } {
  const d = depths(concepts);
  const cols = TRACK_ORDER.filter((t) => concepts.some((c) => c.track === t));
  const nodes: MapNode[] = [];
  for (const [col, track] of cols.entries()) {
    const inTrack = concepts.filter((c) => c.track === track).sort((a, b) => d.get(a.id)! - d.get(b.id)!);
    let lastRow = -1;
    for (const c of inTrack) {
      const row = Math.max(d.get(c.id)!, lastRow + 1);
      lastRow = row;
      nodes.push({ concept: c, status: conceptStatus(c, concepts, lessons), col, row });
    }
  }
  return { nodes, cols };
}

/** The lesson to suggest next: in progress first, then the first available. */
export function nextLesson(nodes: MapNode[]): MapNode | undefined {
  return nodes.find((n) => n.status === 'in-progress') ?? nodes.find((n) => n.status === 'available');
}
