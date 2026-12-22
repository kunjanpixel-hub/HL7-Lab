import { ROADMAP_SPRINTS } from '../data/roadmap';

export interface SprintStat {
  number: 1 | 2 | 3 | 4;
  title: string;
  weeks: string;
  done: number;
  total: number;
  pct: number;
  isComplete: boolean;
}

export interface RoadmapStats {
  totalItems: number;
  completedItems: number;
  overallPct: number;
  currentSprint: SprintStat;
  sprints: SprintStat[];
  allComplete: boolean;
}

export function getRoadmapStats(checkedIds: string[] = []): RoadmapStats {
  const checkedSet = new Set(checkedIds);
  let totalItems = 0;
  let completedItems = 0;

  const sprints: SprintStat[] = ROADMAP_SPRINTS.map((s) => {
    const total = s.items.length;
    const done = s.items.filter((i) => checkedSet.has(i.id)).length;
    totalItems += total;
    completedItems += done;
    return {
      number: s.number,
      title: s.title,
      weeks: s.weeks,
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
      isComplete: done === total && total > 0,
    };
  });

  const overallPct =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const firstIncomplete = sprints.find((s) => !s.isComplete);
  const currentSprint = firstIncomplete ?? sprints[sprints.length - 1];

  return {
    totalItems,
    completedItems,
    overallPct,
    currentSprint,
    sprints,
    allComplete: completedItems === totalItems && totalItems > 0,
  };
}
