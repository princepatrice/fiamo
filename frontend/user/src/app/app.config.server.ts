import { ApplicationConfig, mergeApplicationConfig } from "@angular/core";
import { provideServerRendering, withRoutes } from "@angular/ssr";
import { appConfig } from "./app.config";
import { serverRoutes } from "./app.routes.server";

/**
 * Server-only providers: SSR with the per-route render modes.
 */
const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
};

/**
 * The full server configuration, used by main.server.ts.
 */
export const config = mergeApplicationConfig(appConfig, serverConfig);
