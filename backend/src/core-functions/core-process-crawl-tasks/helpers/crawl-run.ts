import type { CrawlTask } from "../../../../../shared/shared-interfaces";
import {
  CRAWL_HOST_MIN_DELAY_MS,
  CRAWL_MAX_ATTEMPTS,
} from "../../../app-settings";
import { COLLECTIONS, CRAWL_TASK_STATUS } from "../../../constants";
import { setDocuments } from "../../../utils/firestore-documents";
import { sendHttpRequest } from "../../../utils/http-request";
import {
  logArrayInChunks,
  logError,
  logInfo,
  logWarn,
} from "../../../utils/logger";
import { sleep } from "../../../utils/sleep";
import { type TaskUpdate, completeCrawlTask } from "./complete-crawl-task";
import { RobotsGate } from "./robots-gate";
import { splitIntoLanes } from "./split-into-lanes";

/**
 * Finished tasks written per batch during a run, so a run cut short by
 * its timeout loses at most this many task updates.
 */
const FLUSH_EVERY = 20;

/**
 * Lanes run at the same time (each one host-disjoint, see splitIntoLanes).
 * The worker mostly waits on remote sites, so six lanes do about six times
 * the work in the same billed time without hitting any site harder.
 */
const CRAWL_LANES = 6;

/**
 * Error recorded on a task whose URL robots.txt disallows.
 */
const ROBOTS_DISALLOWED_ERROR = "disallowed by robots.txt";

/**
 * Error recorded when a host's robots.txt could not be read (RFC 9309:
 * crawling must wait).
 */
const ROBOTS_UNREACHABLE_ERROR = "robots.txt unreachable";

/**
 * One crawl worker run over a batch of claimed tasks (§11.5 class
 * promotion: the run's deadline, per-host request times and crawl delays,
 * robots.txt gate and buffered task updates are shared by every step).
 *
 * Tasks are split into CRAWL_LANES host-disjoint lanes run at the same
 * time; inside a lane they run one at a time, interleaved by host, so a
 * host never gets two requests at once. Tasks of the same university (on
 * different hosts, so possibly in different lanes) wait for each other,
 * because applying a page reads the university, merges and writes it back:
 * two at once would lose one update. Each task: robots.txt check
 * (disallowed → `skipped_robots`; unreachable → retried later), per-host
 * wait of at least CRAWL_HOST_MIN_DELAY_MS or the host's `Crawl-delay`,
 * fetch through the shared HTTP helper, then parse and apply. A failure is
 * logged with its task and URL and sends the task back to `pending` while
 * it is retryable and has attempts left, otherwise to `failed`. Tasks not
 * started when `startDeadline` passes are released to `pending` with their
 * attempt refunded. Task updates are written in batches of FLUSH_EVERY.
 */
export class CrawlRun {
  private readonly counts = new Map<string, number>();
  private readonly crawlDelays = new Map<string, number>();
  private finished: CrawlTask[] = [];
  private readonly lastRequestAt = new Map<string, number>();
  private readonly universityQueues = new Map<string, Promise<void>>();
  private readonly robots = new RobotsGate((host) => this.waitForHost(host));

  /**
   * @param startDeadline Epoch milliseconds after which no task is started.
   */
  constructor(private readonly startDeadline: number) {}

  /**
   * Processes every task (see the class contract), writes all task updates
   * and logs a per-status summary. Throws only when writing updates fails;
   * the unwritten tasks are then released by the next run's stale sweep.
   */
  async processAll(tasks: readonly CrawlTask[]): Promise<void> {
    const lanes = splitIntoLanes(tasks, CRAWL_LANES);
    logInfo(CrawlRun.name, "run started", {
      count: tasks.length,
      laneSizes: lanes.map((lane) => lane.length).join(","),
      startDeadline: new Date(this.startDeadline).toISOString(),
    });
    try {
      await this.processLanes(lanes);
    } finally {
      await this.flush();
    }
    logInfo(CrawlRun.name, "run finished", {
      counts: Object.fromEntries(this.counts),
    });
  }

  /**
   * Runs every lane at the same time and waits for all of them, so the
   * final flush never races a lane still running. Re-throws the first
   * lane failure (only a failed task-update write can make a lane throw).
   */
  private async processLanes(lanes: readonly CrawlTask[][]): Promise<void> {
    const results = await Promise.allSettled(
      lanes.map((lane) => this.processInOrder(lane)),
    );
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    if (failure !== undefined) throw failure.reason;
  }

  /**
   * Runs one lane's tasks in order until all are done or the start deadline
   * passes.
   */
  private async processInOrder(ordered: readonly CrawlTask[]): Promise<void> {
    for (const [index, task] of ordered.entries()) {
      if (Date.now() > this.startDeadline) {
        await this.releaseUnstarted(ordered.slice(index));
        return;
      }
      const update = await this.oneAtATimePerUniversity(task, () =>
        this.processSafely(task),
      );
      await this.finish(task, update);
    }
  }

  /**
   * Runs `work` once every earlier task of the same university in this run
   * has settled, so their read-merge-write updates never overlap. Tasks
   * without a university run straight away.
   */
  private async oneAtATimePerUniversity(
    task: CrawlTask,
    work: () => Promise<TaskUpdate>,
  ): Promise<TaskUpdate> {
    const key = task.universityId;
    if (key === null) return work();
    const previous = this.universityQueues.get(key) ?? Promise.resolve();
    const current = previous.then(work);
    this.universityQueues.set(
      key,
      current.then(
        () => undefined,
        () => undefined,
      ),
    );
    return current;
  }

  /**
   * Returns tasks the run had no time for to `pending`, refunding the
   * attempt their claim counted, and logs which ones (§20.1).
   */
  private async releaseUnstarted(tasks: readonly CrawlTask[]): Promise<void> {
    logArrayInChunks(
      CrawlRun.name,
      "budget spent, tasks released to pending",
      tasks.map((task) => task.id),
    );
    for (const task of tasks) {
      const refunded = { ...task, attempts: Math.max(0, task.attempts - 1) };
      await this.finish(refunded, {
        contentHash: task.contentHash,
        error: null,
        status: CRAWL_TASK_STATUS.pending,
      });
    }
  }

  /**
   * Processes one task, turning any thrown error (parser, Firestore,
   * malformed URL) into a logged, retryable failure update.
   */
  private async processSafely(task: CrawlTask): Promise<TaskUpdate> {
    try {
      return await this.process(task);
    } catch (error) {
      logError(CrawlRun.name, "task threw", {
        error,
        parserKey: task.parserKey,
        taskId: task.id,
        url: task.url,
      });
      return failureUpdate(task, errorMessage(error), true);
    }
  }

  /**
   * Robots check, host wait, fetch, then parse and apply.
   */
  private async process(task: CrawlTask): Promise<TaskUpdate> {
    const verdict = await this.robots.check(task.url);
    if (verdict.decision === "disallowed") return robotsSkipUpdate(task);
    if (verdict.decision === "unreachable") {
      return failureUpdate(task, ROBOTS_UNREACHABLE_ERROR, true);
    }
    const host = new URL(task.url).host;
    this.crawlDelays.set(host, verdict.crawlDelayMs);
    await this.waitForHost(host);
    const result = await sendHttpRequest({ url: task.url });
    if (!result.ok) return failureUpdate(task, result.error, result.retryable);
    return completeCrawlTask(task, {
      body: result.body,
      contentType: result.contentType,
    });
  }

  /**
   * Waits until the host's spacing has passed since its last request, then
   * records now as its last request. Also used before robots.txt fetches.
   */
  private async waitForHost(host: string): Promise<void> {
    const gapMs = Math.max(
      CRAWL_HOST_MIN_DELAY_MS,
      this.crawlDelays.get(host) ?? 0,
    );
    const waitMs = (this.lastRequestAt.get(host) ?? 0) + gapMs - Date.now();
    if (waitMs > 0) await sleep(waitMs);
    this.lastRequestAt.set(host, Date.now());
  }

  /**
   * Buffers the task with its update, counts its status, and writes the
   * buffer once it holds FLUSH_EVERY tasks.
   */
  private async finish(task: CrawlTask, update: TaskUpdate): Promise<void> {
    const updatedAt = new Date().toISOString();
    this.finished.push({ ...task, ...update, updatedAt });
    this.counts.set(update.status, (this.counts.get(update.status) ?? 0) + 1);
    if (this.finished.length >= FLUSH_EVERY) await this.flush();
  }

  /**
   * Writes the buffered task updates. Firestore errors are logged with the
   * task IDs and re-thrown.
   */
  private async flush(): Promise<void> {
    const batch = this.finished;
    if (batch.length === 0) return;
    this.finished = [];
    try {
      await setDocuments(COLLECTIONS.crawlTasks, batch);
    } catch (error) {
      const taskIds = batch.map((task) => task.id);
      logError(CrawlRun.name, "writing task updates failed", {
        error,
        taskIds,
      });
      throw new Error("[CrawlRun] writing task updates failed", {
        cause: error,
      });
    }
  }
}

/**
 * The update for a failed task: back to `pending` when the failure is
 * retryable and attempts remain, otherwise `failed`. Logs the failure with
 * its task, URL and attempt count.
 */
function failureUpdate(
  task: CrawlTask,
  error: string,
  retryable: boolean,
): TaskUpdate {
  const retry = retryable && task.attempts < CRAWL_MAX_ATTEMPTS;
  logWarn(failureUpdate.name, "task failed", {
    attempts: task.attempts,
    error,
    retry,
    taskId: task.id,
    url: task.url,
  });
  const status = retry ? CRAWL_TASK_STATUS.pending : CRAWL_TASK_STATUS.failed;
  return { contentHash: task.contentHash, error, status };
}

/**
 * The `skipped_robots` update for a URL robots.txt disallows (the gate has
 * already logged the refusal). Final: the task is not retried.
 */
function robotsSkipUpdate(task: CrawlTask): TaskUpdate {
  return {
    contentHash: task.contentHash,
    error: ROBOTS_DISALLOWED_ERROR,
    status: CRAWL_TASK_STATUS.skippedRobots,
  };
}

/**
 * A caught value as a message to store on the task.
 */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
