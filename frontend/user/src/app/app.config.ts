import { provideHttpClient, withFetch } from "@angular/common/http";
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from "@angular/core";
import {
  provideClientHydration,
  withEventReplay,
} from "@angular/platform-browser";
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from "@angular/router";
import { routes } from "./app.routes";

/**
 * Browser application providers: zoneless change detection, hydration with
 * event replay and HTTP transfer cache, fetch-based HTTP for SSR, and a
 * router with route-param inputs, scroll restoration and view transitions
 * (the CSS disables their animation under prefers-reduced-motion).
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        anchorScrolling: "enabled",
        scrollPositionRestoration: "enabled",
      }),
      withViewTransitions({ skipInitialTransition: true }),
    ),
    provideZonelessChangeDetection(),
  ],
};
