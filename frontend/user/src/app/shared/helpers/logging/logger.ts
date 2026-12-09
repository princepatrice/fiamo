import { environment } from "../../../../environments/environment";

/**
 * The browser console, reached through globalThis so this module is the
 * site's single logging sink (§13.2, §13.8). Nothing else may log.
 */
const SINK: Console = globalThis.console;

/**
 * Logs a verbose diagnostic line, only when the environment's `debug` flag
 * is on (development). Format: `[functionName] description: key=value`.
 */
export function logDebug(
  functionName: string,
  description: string,
  data: Record<string, unknown> = {},
): void {
  if (environment.debug) {
    SINK.debug(formatLine(functionName, description, data));
  }
}

/**
 * Logs a failure with its context, in every environment, so a support
 * request can be traced from the browser console.
 */
export function logError(
  functionName: string,
  description: string,
  data: Record<string, unknown> = {},
): void {
  SINK.error(formatLine(functionName, description, data));
}

/**
 * Builds `[functionName] description: key=value key2=value2`.
 */
function formatLine(
  functionName: string,
  description: string,
  data: Record<string, unknown>,
): string {
  const pairs = Object.entries(data)
    .map(([key, value]) => `${key}=${stringify(value)}`)
    .join(" ");
  return `[${functionName}] ${description}${pairs ? `: ${pairs}` : ""}`;
}

/**
 * Turns a logged value into text; objects are serialized as JSON.
 */
function stringify(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
