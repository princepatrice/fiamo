import * as functionsLogger from "firebase-functions/logger";
import { getCorrelationId } from "./helpers/correlation-context";

/**
 * Longest message, in characters, written as a single log entry. Cloud
 * Logging rejects entries over 256 KB, so longer lines are split into
 * numbered parts rather than silently truncated.
 */
const MAX_LOG_MESSAGE_LENGTH = 50_000;

/**
 * Number of array items written per log entry by logArrayInChunks.
 */
const LOG_ARRAY_CHUNK_SIZE = 25;

/**
 * Key/value pairs appended to a log line as `key=value`. Values that are not
 * strings are JSON-serialized; Error instances keep name, message and stack.
 */
type LogFields = Record<string, unknown>;

/**
 * Cloud Logging severities this logger writes.
 */
type LogSeverity = "error" | "info" | "warn";

/**
 * Logs a normal event in the standard format
 * `[functionName] description: key=value ... correlationId=...`.
 * PII is logged in full (§13.7); never pass secrets or card data.
 */
export function logInfo(
  functionName: string,
  description: string,
  fields: LogFields = {},
): void {
  writeLog("info", functionName, formatLine(functionName, description, fields));
}

/**
 * Logs a deviation that did not fail the request, such as a rejected
 * request or a missing optional document. Same format as logInfo.
 */
export function logWarn(
  functionName: string,
  description: string,
  fields: LogFields = {},
): void {
  writeLog("warn", functionName, formatLine(functionName, description, fields));
}

/**
 * Logs a failure. Pass the caught value as `fields.error` together with the
 * input that was being processed, so the failing segment is identifiable
 * from this line alone.
 */
export function logError(
  functionName: string,
  description: string,
  fields: LogFields = {},
): void {
  writeLog(
    "error",
    functionName,
    formatLine(functionName, description, fields),
  );
}

/**
 * Logs a large array as several numbered entries of LOG_ARRAY_CHUNK_SIZE
 * items each, so no single entry is oversized and every item stays
 * recoverable. Logs one entry with `count=0` for an empty array.
 */
export function logArrayInChunks(
  functionName: string,
  description: string,
  items: readonly unknown[],
): void {
  const chunkCount = Math.max(
    1,
    Math.ceil(items.length / LOG_ARRAY_CHUNK_SIZE),
  );
  for (let index = 0; index < chunkCount; index++) {
    const start = index * LOG_ARRAY_CHUNK_SIZE;
    logInfo(functionName, `${description} (chunk ${index + 1}/${chunkCount})`, {
      count: items.length,
      items: items.slice(start, start + LOG_ARRAY_CHUNK_SIZE),
    });
  }
}

/**
 * Builds the standard log line and appends the current correlation ID.
 */
function formatLine(
  functionName: string,
  description: string,
  fields: LogFields,
): string {
  const allFields: LogFields = { ...fields, correlationId: getCorrelationId() };
  const pairs = Object.entries(allFields).map(
    ([key, value]) => `${key}=${formatValue(value)}`,
  );
  return `[${functionName}] ${description}: ${pairs.join(" ")}`;
}

/**
 * Renders one field value. Strings are written as-is; Errors keep their
 * name, message, stack and cause; anything that cannot be serialized (for
 * example a circular object) is written as `[unserializable: ...]` instead of
 * throwing, because a logging failure must never fail the request.
 */
function formatValue(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value instanceof Error) {
    return JSON.stringify({
      cause: value.cause === undefined ? undefined : formatValue(value.cause),
      message: value.message,
      name: value.name,
      stack: value.stack,
    });
  }
  try {
    return JSON.stringify(value) ?? String(value);
  } catch (serializationError) {
    return `[unserializable: ${String(value)} reason=${String(serializationError)}]`;
  }
}

/**
 * Writes a line to Cloud Logging with the correlation ID as structured data.
 * Lines over MAX_LOG_MESSAGE_LENGTH are split into numbered parts, each
 * prefixed with the function name so every part is attributable.
 */
function writeLog(
  severity: LogSeverity,
  functionName: string,
  line: string,
): void {
  const metadata = { correlationId: getCorrelationId() };
  if (line.length <= MAX_LOG_MESSAGE_LENGTH) {
    functionsLogger[severity](line, metadata);
    return;
  }
  const partCount = Math.ceil(line.length / MAX_LOG_MESSAGE_LENGTH);
  for (let index = 0; index < partCount; index++) {
    const start = index * MAX_LOG_MESSAGE_LENGTH;
    const part = line.slice(start, start + MAX_LOG_MESSAGE_LENGTH);
    functionsLogger[severity](
      `[${functionName}] (part ${index + 1}/${partCount}) ${part}`,
      metadata,
    );
  }
}
