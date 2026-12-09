import type { CrawlTask } from "../../../../../shared/shared-interfaces";

/**
 * Orders tasks round-robin across hosts (one task per host in turn, each
 * host's tasks keeping their order), so consecutive requests rarely hit the
 * same host and per-host spacing costs little waiting. Tasks with an
 * unparsable URL share one group and fail when processed.
 */
export function interleaveByHost(tasks: readonly CrawlTask[]): CrawlTask[] {
  const queues = new Map<string, CrawlTask[]>();
  for (const task of tasks) {
    const host = URL.canParse(task.url) ? new URL(task.url).host : "";
    queues.set(host, [...(queues.get(host) ?? []), task]);
  }
  const ordered: CrawlTask[] = [];
  const longest = Math.max(
    0,
    ...[...queues.values()].map((queue) => queue.length),
  );
  for (let round = 0; round < longest; round++) {
    for (const queue of queues.values()) {
      const task = queue[round];
      if (task !== undefined) ordered.push(task);
    }
  }
  return ordered;
}
