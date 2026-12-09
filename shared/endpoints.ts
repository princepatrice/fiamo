/**
 * Registry of every public HTTP endpoint: the exported Cloud Function name,
 * which is also the last segment of its URL
 * (`https://us-central1-<project>.cloudfunctions.net/<name>`). The backend
 * exports a function under each name from backend/src/index.ts; the frontend
 * builds request URLs from these names. All are GET.
 *
 * - `getCatalogue` → ApiResponse<CatalogueSnapshot>, no query.
 * - `getScholarship` → ApiResponse<ScholarshipDetail>, query DetailQuery.
 * - `getUniversity` → ApiResponse<UniversityDetail>, query DetailQuery.
 * - `getCountry` → ApiResponse<CountryDetail>, query CountryQuery.
 * - `getGuide` → ApiResponse<Guide>, query DetailQuery.
 * - `healthCheck` → ApiResponse<HealthStatus>, no query.
 *
 * Unknown IDs answer 404 with an ApiErrorResponse. Only `published`
 * listings are ever returned.
 */
export const ENDPOINTS = {
  getCatalogue: "handleGetCatalogue",
  getCountry: "handleGetCountry",
  getGuide: "handleGetGuide",
  getScholarship: "handleGetScholarship",
  getUniversity: "handleGetUniversity",
  healthCheck: "handleHealthCheck",
} as const;
