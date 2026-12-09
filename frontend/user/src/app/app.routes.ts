import { Routes } from "@angular/router";
import { ENGLISH_PATH_PREFIX, ROUTE_SEGMENTS } from "./constants";

/**
 * The site's pages, lazy-loaded. Mounted twice: at the root in French and
 * under `/en` in English; I18nService reads the language from the URL.
 */
const PAGE_ROUTES: Routes = [
  {
    loadComponent: () => import("./pages/home/home").then((m) => m.HomePage),
    path: "",
    pathMatch: "full",
  },
  {
    loadComponent: () =>
      import("./pages/scholarship-list/scholarship-list").then(
        (m) => m.ScholarshipListPage,
      ),
    path: ROUTE_SEGMENTS.scholarships,
  },
  {
    loadComponent: () =>
      import("./pages/scholarship-detail/scholarship-detail").then(
        (m) => m.ScholarshipDetailPage,
      ),
    path: `${ROUTE_SEGMENTS.scholarships}/:id`,
  },
  {
    loadComponent: () =>
      import("./pages/university-list/university-list").then(
        (m) => m.UniversityListPage,
      ),
    path: ROUTE_SEGMENTS.universities,
  },
  {
    loadComponent: () =>
      import("./pages/university-detail/university-detail").then(
        (m) => m.UniversityDetailPage,
      ),
    path: `${ROUTE_SEGMENTS.universities}/:id`,
  },
  {
    loadComponent: () =>
      import("./pages/country/country-page").then((m) => m.CountryPage),
    path: `${ROUTE_SEGMENTS.countries}/:code`,
  },
  {
    loadComponent: () =>
      import("./pages/guide-list/guide-list").then((m) => m.GuideListPage),
    path: ROUTE_SEGMENTS.guides,
  },
  {
    loadComponent: () =>
      import("./pages/guide-detail/guide-detail").then(
        (m) => m.GuideDetailPage,
      ),
    path: `${ROUTE_SEGMENTS.guides}/:id`,
  },
  {
    loadComponent: () => import("./pages/about/about").then((m) => m.AboutPage),
    path: ROUTE_SEGMENTS.about,
  },
  {
    loadComponent: () =>
      import("./pages/not-found/not-found").then((m) => m.NotFoundPage),
    path: "**",
  },
];

/**
 * Root route table: English pages under `/en`, French pages at the root.
 */
export const routes: Routes = [
  { children: PAGE_ROUTES, path: ENGLISH_PATH_PREFIX },
  ...PAGE_ROUTES,
];
