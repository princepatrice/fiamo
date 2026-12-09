import type { Request } from "firebase-functions/v2/https";
import type { Response } from "express";
import { CORRELATION_ID_HEADER, HTTP_METHOD } from "../../constants";
import { logWarn } from "../logger";

/**
 * Browser origins allowed to call the API: the public site on Firebase
 * Hosting (both default domains of project fiamo-576f0) and the local Angular
 * dev server (`ng serve`, port 4200). The 3000/3001 entries are the earlier
 * local frontends. Add a custom domain here when one is connected, or
 * browsers will block every call from it.
 */
const ALLOWED_ORIGINS: readonly string[] = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:4200",
  "https://fiamo-576f0.firebaseapp.com",
  "https://fiamo-576f0.web.app",
];

/**
 * Header that names the one origin allowed to read the response.
 */
const ALLOW_ORIGIN_HEADER = "Access-Control-Allow-Origin";

/**
 * CORS headers that are the same for every allowed origin. Browsers may send
 * `Authorization`, `Content-Type` and the correlation header, may read the
 * correlation header back, and may cache a preflight answer for an hour.
 * `Vary: Origin` stops shared caches from serving one origin's answer to
 * another.
 */
const STATIC_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Headers": `Authorization, Content-Type, ${CORRELATION_ID_HEADER}`,
  "Access-Control-Allow-Methods": Object.values(HTTP_METHOD).join(", "),
  "Access-Control-Expose-Headers": CORRELATION_ID_HEADER,
  "Access-Control-Max-Age": "3600",
  Vary: "Origin",
};

/**
 * Sets CORS headers when the request's Origin is in ALLOWED_ORIGINS. Requests
 * with no Origin (curl, server-to-server) need no CORS headers and pass
 * through. A disallowed origin gets no headers, so the browser blocks the
 * response; the backend itself does not reject the request.
 */
export function applyCorsHeaders(request: Request, response: Response): void {
  const origin = request.headers.origin;
  if (origin === undefined) {
    return;
  }
  if (!ALLOWED_ORIGINS.includes(origin)) {
    logWarn(applyCorsHeaders.name, "origin not allowed", { origin });
    return;
  }
  response.setHeader(ALLOW_ORIGIN_HEADER, origin);
  for (const [name, value] of Object.entries(STATIC_CORS_HEADERS)) {
    response.setHeader(name, value);
  }
}
