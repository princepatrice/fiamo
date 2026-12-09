import { RenderMode, ServerRoute } from "@angular/ssr";
import { ENGLISH_PATH_PREFIX, ROUTE_SEGMENTS } from "./constants";

/**
 * Pages without parameters, prerendered at build time in both languages.
 */
const STATIC_PATHS = [
  "",
  ROUTE_SEGMENTS.scholarships,
  ROUTE_SEGMENTS.universities,
  ROUTE_SEGMENTS.guides,
  ROUTE_SEGMENTS.about,
];

/**
 * Render mode per route: static pages are prerendered (their catalogue
 * loads in the browser); detail and country pages are rendered on request
 * so their title and content come from the live data; anything else is a
 * server-rendered 404 page.
 */
export const serverRoutes: ServerRoute[] = [
  ...STATIC_PATHS.flatMap((path): ServerRoute[] => [
    { path, renderMode: RenderMode.Prerender },
    {
      path: path ? `${ENGLISH_PATH_PREFIX}/${path}` : ENGLISH_PATH_PREFIX,
      renderMode: RenderMode.Prerender,
    },
  ]),
  { path: "**", renderMode: RenderMode.Server },
];
