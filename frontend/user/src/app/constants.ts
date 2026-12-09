/**
 * Profile budget meaning "I need a full scholarship, I cannot pay anything".
 * Read by the wizard, the eligibility engine and the profile chips.
 */
export const BUDGET_FULL_SCHOLARSHIP = 0;

/**
 * Budget value meaning "no limit": used by the profile and by the university
 * budget filter.
 */
export const BUDGET_NO_LIMIT = -1;

/**
 * Profile average meaning "I prefer not to say".
 */
export const AVERAGE_NOT_SAID = 0;

/**
 * First path segment of every English page (`/en/...`). French pages have no
 * prefix. Read by the routes and by I18nService.
 */
export const ENGLISH_PATH_PREFIX = "en";

/**
 * Registry of the site's top-level path segments, shared by the route table,
 * the language switch and every link builder.
 */
export const ROUTE_SEGMENTS = {
  about: "a-propos",
  countries: "pays",
  guides: "guides",
  scholarships: "bourses",
  universities: "universites",
} as const;

/**
 * Registry of localStorage keys. `documentsPrefix` is followed by a
 * scholarship id to store that page's document ticks.
 */
export const STORAGE_KEYS = {
  catalogue: "fiamo-catalogue",
  documentsPrefix: "fiamo-docs-",
  profile: "fiamo-profile",
  wizardSeen: "fiamo-seen",
} as const;
