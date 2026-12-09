import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Placeholder correlation ID reported by the logger for work that runs
 * outside any entry point, such as module initialization or manual scripts.
 */
const NO_CORRELATION_ID = "none";

/**
 * Per-request storage for the correlation ID. AsyncLocalStorage carries the
 * value through every await inside the request, so deep helpers can log it
 * without the ID being threaded through their arguments.
 */
const correlationStorage = new AsyncLocalStorage<string>();

/**
 * Runs `work` with `correlationId` attached to every log line it produces,
 * including lines from asynchronous continuations. Called once per request by
 * the withCorrelationId entry-point wrapper.
 */
export function runWithCorrelationId<T>(
  correlationId: string,
  work: () => T,
): T {
  return correlationStorage.run(correlationId, work);
}

/**
 * Returns the correlation ID of the request currently executing, or "none"
 * when called outside runWithCorrelationId. Never throws.
 */
export function getCorrelationId(): string {
  return correlationStorage.getStore() ?? NO_CORRELATION_ID;
}
