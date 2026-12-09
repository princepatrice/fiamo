import { logError } from "../../../../utils/logger";

/**
 * Parses a JSON payload fetched by the crawler. The result is cast to `T`
 * without runtime validation; parsers read it defensively.
 *
 * @throws Error naming the URL when the payload is not valid JSON.
 */
export function parseJsonBody<T>(json: string, url: string): T {
  try {
    return JSON.parse(json) as T;
  } catch (error) {
    logError(parseJsonBody.name, "payload is not valid JSON", {
      error,
      length: json.length,
      url,
    });
    throw new Error(`[parseJsonBody] invalid JSON from ${url}`, {
      cause: error,
    });
  }
}
