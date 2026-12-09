import type { CrawlTask } from "../../../../../shared/shared-interfaces";
import { interleaveByHost } from "./interleave-by-host";

/**
 * Splits tasks into at most `laneCount` lanes that the crawl worker runs at
 * the same time. Every task of one host lands in the same lane, so a host
 * is never sent two requests at once and per-host spacing stays valid.
 * Host groups are dealt largest first to the lane with the fewest tasks,
 * which keeps lanes about even; each lane is then ordered round-robin by
 * host (interleaveByHost). Empty lanes are dropped. Tasks with an
 * unparsable URL share one group and fail when processed.
 */
export function splitIntoLanes(
  tasks: readonly CrawlTask[],
  laneCount: number,
): CrawlTask[][] {
  const lanes: CrawlTask[][] = Array.from({ length: laneCount }, () => []);
  const largestFirst = [...groupByHost(tasks).values()].sort(
    (a, b) => b.length - a.length,
  );
  for (const group of largestFirst) {
    const lightest = lanes.reduce((min, lane) =>
      lane.length < min.length ? lane : min,
    );
    lightest.push(...group);
  }
  return lanes.filter((lane) => lane.length > 0).map(interleaveByHost);
}

/**
 * Tasks grouped by URL host, each group keeping the tasks' order.
 */
function groupByHost(tasks: readonly CrawlTask[]): Map<string, CrawlTask[]> {
  const groups = new Map<string, CrawlTask[]>();
  for (const task of tasks) {
    const host = URL.canParse(task.url) ? new URL(task.url).host : "";
    groups.set(host, [...(groups.get(host) ?? []), task]);
  }
  return groups;
}
