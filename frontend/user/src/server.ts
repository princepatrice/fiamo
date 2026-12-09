import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from "@angular/ssr/node";
import express from "express";
import { join } from "node:path";
import { logError } from "./app/shared/helpers/logging/logger";

/**
 * Folder of the built browser assets, served statically.
 */
const BROWSER_DIST_FOLDER = join(import.meta.dirname, "../browser");

/**
 * Port used when the PORT environment variable is not set.
 */
const DEFAULT_PORT = 4000;

/**
 * Long cache for hashed static assets.
 */
const STATIC_MAX_AGE = "1y";

/**
 * The Express server: static files first, then Angular SSR for every page.
 */
const app = express();

/**
 * Angular's server rendering engine.
 */
const angularApp = new AngularNodeAppEngine();

app.use(
  express.static(BROWSER_DIST_FOLDER, {
    index: false,
    maxAge: STATIC_MAX_AGE,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env["pm_id"]) {
  const port = process.env["PORT"] || DEFAULT_PORT;
  app.listen(port, (error) => {
    if (error) {
      logError("server.listen", "could not start the SSR server", {
        error: String(error),
        port,
      });
      throw error;
    }
  });
}

/**
 * Request handler used by the Angular CLI (dev server and build) and by
 * Firebase App Hosting.
 */
export const reqHandler = createNodeRequestHandler(app);
