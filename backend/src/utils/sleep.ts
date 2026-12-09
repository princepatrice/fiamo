/**
 * Resolves after `milliseconds`. Used for retry backoff in the shared HTTP
 * helper and for per-host spacing in the crawl worker. Never rejects.
 */
export function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
