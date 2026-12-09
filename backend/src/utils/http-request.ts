import { CRAWLER_USER_AGENT } from "../constants";
import { readLimitedBody } from "./helpers/read-limited-body";
import { logInfo, logWarn } from "./logger";
import { sleep } from "./sleep";

/**
 * Time allowed for one attempt, headers and body included.
 */
const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Largest body accepted by default (3 MiB). Bigger responses are refused
 * without being fully downloaded.
 */
const DEFAULT_MAX_BODY_BYTES = 3_145_728;

/**
 * Retries after the first attempt for a retryable failure (network error,
 * timeout, 429, 5xx). Three attempts in total.
 */
const MAX_RETRIES = 2;

/**
 * Delay before the first retry; doubled before each later one.
 */
const RETRY_BASE_DELAY_MS = 2_000;

/**
 * Lowest HTTP status treated as a server error worth retrying.
 */
const SERVER_ERROR_MIN_STATUS = 500;

/**
 * "Too Many Requests": the server asked us to slow down, so it is retried
 * after backoff.
 */
const TOO_MANY_REQUESTS_STATUS = 429;

/**
 * Accept header when the caller names none: HTML first, JSON accepted.
 */
const DEFAULT_ACCEPT =
  "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8";

/**
 * Header read to report what kind of body came back.
 */
const CONTENT_TYPE_HEADER = "content-type";

/**
 * Input of sendHttpRequest. Only GET is supported: the backend only reads
 * public pages and APIs. Nothing personal is ever sent: the only headers are
 * Accept and the generic CRAWLER_USER_AGENT. `maxRetries` overrides
 * MAX_RETRIES (0 gives a single attempt) and `timeoutMs` overrides
 * DEFAULT_TIMEOUT_MS, for callers that would rather fail fast.
 */
export interface HttpRequestOptions {
  accept?: string;
  maxBodyBytes?: number;
  maxRetries?: number;
  timeoutMs?: number;
  url: string;
}

/**
 * Outcome of sendHttpRequest. On success `finalUrl` is the URL after
 * redirects and `body` the decoded text. On failure `status` is the HTTP
 * status, or null when no response arrived (network error, timeout), and
 * `retryable` says whether trying again later could succeed.
 */
export type HttpRequestResult =
  | {
      body: string;
      contentType: string;
      finalUrl: string;
      ok: true;
      status: number;
    }
  | { error: string; ok: false; retryable: boolean; status: number | null };

/**
 * The single shared outgoing-HTTP helper (§14): every request the backend
 * sends goes through here. GET with a timeout, a body-size cap, a generic
 * identifying User-Agent, and up to MAX_RETRIES retries (or
 * `options.maxRetries`) with exponential backoff on network errors,
 * timeouts, 429 and 5xx.
 *
 * Never throws: every failure becomes a typed `{ ok: false }` result, logged
 * here with the URL, so callers decide what a failure means for them.
 */
export async function sendHttpRequest(
  options: HttpRequestOptions,
): Promise<HttpRequestResult> {
  logInfo(sendHttpRequest.name, "sending request", { ...options });
  let result = await attemptRequest(options);
  for (let retry = 1; retry <= (options.maxRetries ?? MAX_RETRIES); retry++) {
    if (result.ok || !result.retryable) break;
    const delayMs = RETRY_BASE_DELAY_MS * 2 ** (retry - 1);
    logWarn(sendHttpRequest.name, "retrying request", {
      delayMs,
      error: result.error,
      retry,
      url: options.url,
    });
    await sleep(delayMs);
    result = await attemptRequest(options);
  }
  logRequestOutcome(options.url, result);
  return result;
}

/**
 * One GET attempt. A thrown fetch error (DNS, connection, timeout abort, or a
 * body read failure) becomes a retryable failure.
 */
async function attemptRequest(
  options: HttpRequestOptions,
): Promise<HttpRequestResult> {
  try {
    const response = await fetch(options.url, {
      headers: {
        Accept: options.accept ?? DEFAULT_ACCEPT,
        "User-Agent": CRAWLER_USER_AGENT,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    return await toRequestResult(response, options);
  } catch (error) {
    logWarn(attemptRequest.name, "attempt failed", { error, url: options.url });
    return { error: String(error), ok: false, retryable: true, status: null };
  }
}

/**
 * Converts a response into a result: non-2xx statuses become failures
 * (retryable for 429 and 5xx), an oversized body becomes a non-retryable
 * failure, anything else a success with the decoded body.
 */
async function toRequestResult(
  response: Response,
  options: HttpRequestOptions,
): Promise<HttpRequestResult> {
  const status = response.status;
  if (!response.ok) {
    await response.body?.cancel();
    const retryable =
      status === TOO_MANY_REQUESTS_STATUS || status >= SERVER_ERROR_MIN_STATUS;
    return { error: `HTTP ${status}`, ok: false, retryable, status };
  }
  const maxBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const body = await readLimitedBody(response, maxBytes);
  if (!body.ok) {
    return { error: body.reason, ok: false, retryable: false, status };
  }
  const contentType = response.headers.get(CONTENT_TYPE_HEADER) ?? "";
  const finalUrl = response.url || options.url;
  return { body: body.text, contentType, finalUrl, ok: true, status };
}

/**
 * Logs the final outcome after any retries: the body size and type on
 * success, the error and status on failure.
 */
function logRequestOutcome(url: string, result: HttpRequestResult): void {
  if (!result.ok) {
    logWarn(logRequestOutcome.name, "request failed", { ...result, url });
    return;
  }
  logInfo(logRequestOutcome.name, "request succeeded", {
    bodyLength: result.body.length,
    contentType: result.contentType,
    finalUrl: result.finalUrl,
    status: result.status,
    url,
  });
}
