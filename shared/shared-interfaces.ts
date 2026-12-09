/**
 * User-facing text in French and English. French is required because it is
 * the site's default language; English is optional until translated.
 */
export interface LocalizedText {
  en?: string;
  fr: string;
}

/**
 * Whether Togolese students may apply. `to_verify` means the source was
 * ambiguous and the listing shows an "À vérifier" badge, never a guess.
 */
export type OpenToTogolese = "no" | "to_verify" | "yes";

/**
 * Lifecycle of an admin-managed listing. Only `published` documents are
 * readable by the public (enforced in firestore.rules). `expired` is set when
 * a deadline has passed, automatically or by an admin.
 */
export type PublicationStatus = "draft" | "expired" | "published";

/**
 * Study levels the site filters on. `bachelor` covers the French "Licence".
 */
export type StudyLevel = "bachelor" | "master" | "phd";

/**
 * Whether a scholarship covers all study costs or only part of them.
 */
export type FundingType = "full" | "partial";

/**
 * Categories used to group how-to guides on the /guides page.
 */
export type GuideCategory =
  "application" | "documents" | "language_tests" | "visa";

/**
 * Roles granted to Fiamo team members. Mirrored as a Firebase Auth custom
 * claim (`admin: true`) so the request validator can authorize without a
 * Firestore read.
 */
export type AdminRole = "admin";

/**
 * Where a listing's data came from. `manual` was typed in by the Fiamo team;
 * `scraped` was extracted from the official site by the discovery system.
 */
export type DataOrigin = "manual" | "scraped";

/**
 * Whether a person has checked a listing against its official source.
 * Scraped listings are always `unverified` until an admin exists to check
 * them; the frontend shows a "Non vérifié — à confirmer sur le site officiel"
 * badge for `unverified` listings.
 */
export type VerificationStatus = "unverified" | "verified";

/**
 * Families of language test used in admission and scholarship criteria.
 * `tcf_delf` is a French certificate (TCF, TEF, DELF or DALF); `german` is a
 * German certificate expressed as a CEFR level; `hsk` is the Chinese test.
 */
export type LanguageTestKind = "german" | "hsk" | "ielts" | "tcf_delf";

/**
 * One language requirement. `minimum` is the lowest accepted result in the
 * test's own scale, as a string: an IELTS band for `ielts` ("6.5"), a CEFR
 * level for `tcf_delf` and `german` ("B2"), an HSK level for `hsk` ("4").
 * Other tests a source accepts as equivalent (TOEFL, Duolingo) are mapped to
 * the IELTS band the source states, or left in the free-text requirements.
 */
export interface LanguageRequirement {
  kind: LanguageTestKind;
  minimum: string;
}

/**
 * What a scholarship pays for, one value per item. Used for the coverage
 * checklist on scholarship pages and the "Bourse complète" filter.
 */
export type CoverageItem =
  | "flight"
  | "health_insurance"
  | "housing"
  | "language_course"
  | "monthly_allowance"
  | "tuition";

/**
 * How a student obtains a scholarship: `self` applies to the funder
 * directly; `via_university` applies through the host university, which
 * submits or nominates (Eiffel, CSC Type B); `automatic_on_admission` is
 * granted with the admission offer without a separate application.
 */
export type ApplicantRoute =
  "automatic_on_admission" | "self" | "via_university";

/**
 * The platform an international applicant uses to apply to a university.
 * `campus_france` is the Études en France procedure; `direct` is the
 * university's own portal.
 */
export type ApplicationPlatform =
  "campus_france" | "common_app" | "csc_portal" | "direct" | "uni_assist";

/**
 * How a university funds international students. `need_blind`: asking for
 * aid never affects admission and full demonstrated need is met;
 * `need_aware`: asking for aid can affect admission; `merit_only`: awards
 * on merit only; `none`: no institutional aid for international students;
 * `unknown`: the source did not say.
 */
export type FinancialAidPolicy =
  "merit_only" | "need_aware" | "need_blind" | "none" | "unknown";

/**
 * Ownership of a university, shown as a tag and used as a filter.
 */
export type InstitutionType = "private" | "public" | "unknown";

/**
 * An amount of money in a named currency. `currency` is an ISO 4217 code.
 */
export interface MoneyAmount {
  amount: number;
  currency: string;
}

/**
 * Maximum age, in years, accepted at the time of application, per study
 * level. A level that is absent has no age limit. A source saying "under 30"
 * is stored as 29.
 */
export type AgeLimits = Partial<Record<StudyLevel, number>>;

/**
 * A tuition range for a university, in one currency. Either bound may be
 * absent when the source publishes only a minimum or a maximum.
 */
export interface TuitionRange {
  currency: string;
  max?: number;
  min?: number;
}

/**
 * Country-specific practical advice shown on /pays/[country].
 */
export interface CountryGuide {
  costOfLiving: LocalizedText;
  languageTests: LocalizedText;
  visa: LocalizedText;
}

/**
 * A destination country. Stored in `countries/{code}`; `id` equals `code`.
 *
 * Field notes:
 * - `currencyCode` is the local currency; `xofPerCurrencyUnit` converts one
 *   unit of it to FCFA (XOF) for budget filters. EUR is pegged at 655.957;
 *   other rates are approximate and refreshed by hand.
 * - `estimatedLivingCostXofPerYear` is a rough yearly cost of housing, food
 *   and transport, in FCFA, used for the "coût estimé par an" figures.
 * - `mandatoryProcedure` and `proofOfFunds` are the country-level rules shown
 *   on every university page of that country (Études en France, blocked
 *   account, CAQ…).
 */
export interface Country {
  code: string;
  createdAt: string;
  currencyCode: string;
  estimatedLivingCostXofPerYear: number;
  flagEmoji: string;
  guide: CountryGuide;
  id: string;
  mandatoryProcedure: LocalizedText;
  name: LocalizedText;
  proofOfFunds: LocalizedText;
  updatedAt: string;
  xofPerCurrencyUnit: number;
}

/**
 * A field of study used to tag programs and scholarships. Stored in
 * `fieldsOfStudy/{slug}`; `id` is a stable kebab-case slug such as
 * `computer-science`.
 */
export interface FieldOfStudy {
  createdAt: string;
  id: string;
  name: LocalizedText;
  updatedAt: string;
}

/**
 * A university listing. Stored in `universities/{slug}`; `id` is the
 * kebab-case slug used in /universites/[slug], built from the official
 * website's domain (`mcgill.ca` → `mcgill-ca`) so rediscovery never creates a
 * duplicate. `isSampleData` marks demo records so they are never mistaken
 * for verified facts. `sourceUrl` is the official page the information was
 * taken from.
 *
 * Field notes:
 * - `estimatedTuitionXofPerYear` is the lowest yearly tuition for an
 *   international student converted to FCFA, or null when unknown; budget
 *   filters add the country's living cost to it.
 * - `preparatoryYearForBac` is true when a BAC holder must first complete a
 *   preparatory year (Germany's Studienkolleg) before a Bachelor.
 * - `applicationFee` is null when the application is free or the fee is
 *   unknown; `applicationFeeKnown` tells the two apart.
 * - `missingFields` lists the names of fields extraction could not fill; a
 *   scraped listing is published only when its key fields are present (see
 *   DiscoveryPublicationRule).
 * - `lastVerifiedAt` is null while `verification` is `unverified`.
 * - `photo` is absent until the crawler finds one (see UniversityPhoto);
 *   pages then show the country illustration instead.
 * - `eligibility`, `applicationSteps` and `requiredDocuments` are copied
 *   word for word from the admissions page's matching sections, in the
 *   page's own language (see SourcedList); `programCatalogue` lists the
 *   degree programmes found on its programmes page. Each is absent until
 *   the crawler finds it: the detail page then shows nothing for it.
 */
export interface University {
  acceptsInternationalStudents: boolean;
  admissionRequirements: LocalizedText;
  applicationFee: MoneyAmount | null;
  applicationFeeKnown: boolean;
  applicationPlatform: ApplicationPlatform;
  applicationSteps?: SourcedList;
  city: string;
  countryCode: string;
  createdAt: string;
  dataOrigin: DataOrigin;
  description: LocalizedText;
  eligibility?: SourcedList;
  estimatedTuitionXofPerYear: number | null;
  feeWaiverPossible: boolean;
  financialAidPolicy: FinancialAidPolicy;
  id: string;
  institutionType: InstitutionType;
  internationalAdmissionsUrl: string | null;
  isSampleData: boolean;
  languageRequirements: LanguageRequirement[];
  languagesOfInstruction: string[];
  lastScrapedAt: string | null;
  lastVerifiedAt: string | null;
  levels: StudyLevel[];
  logoUrl?: string;
  missingFields: string[];
  name: string;
  photo?: UniversityPhoto;
  preparatoryYearForBac: boolean;
  programCatalogue?: ProgramCatalogue;
  requiredDocuments?: SourcedList;
  scholarshipPageUrl: string | null;
  sourceUrl: string;
  status: PublicationStatus;
  tuitionRange: TuitionRange;
  updatedAt: string;
  verification: VerificationStatus;
  websiteUrl: string;
}

/**
 * Items copied word for word from one section of an official page (for
 * example the bullet points under "Entry requirements"), never translated
 * or rewritten. `items` keep the page's order. `language` is the page's
 * ISO 639-1 code from its `<html lang>` ("en", "fr", "de", "zh"), or null
 * when the page does not say; the site marks the text with it so a
 * visitor's browser can offer a translation. `sourceUrl` is the page.
 */
export interface SourcedList {
  items: string[];
  language: string | null;
  sourceUrl: string;
}

/**
 * A degree programme named on a university's programmes page. `level` is
 * read from the degree word in its name (Bachelor, Master, PhD, Licence,
 * Doctorat…), null when the name has none; `url` is the programme's own
 * page when the name was a link, else null. `name` is as written.
 */
export interface OfferedProgram {
  level: StudyLevel | null;
  name: string;
  url: string | null;
}

/**
 * The degree programmes found on one programmes page of a university, in
 * page order, with the page's language (as in SourcedList) and URL.
 */
export interface ProgramCatalogue {
  language: string | null;
  programs: OfferedProgram[];
  sourceUrl: string;
}

/**
 * Where a university photo came from: a free-licensed Wikimedia Commons
 * file (preferred), or the share picture (`og:image`) the university's own
 * home page declares (fallback, used without a license).
 */
export type UniversityPhotoSource = "website" | "wikimedia";

/**
 * A real photo of a university, shown on its card and detail page.
 *
 * Field notes:
 * - `url` is the image itself (a ~960px Commons thumbnail, or the site's
 *   share picture as published).
 * - `pageUrl` is where the photo is credited: the Commons file page, or the
 *   university home page it was read from.
 * - `credit` is the author and `license` the license's short name (e.g.
 *   "CC BY-SA 4.0"), both from the Commons file page; both are null for a
 *   `website` photo. Displaying a `wikimedia` photo requires showing them
 *   with a link to `pageUrl`.
 */
export interface UniversityPhoto {
  credit: string | null;
  license: string | null;
  pageUrl: string;
  source: UniversityPhotoSource;
  url: string;
}

/**
 * A program offered by a university. Stored in the top-level `programs`
 * collection (not a subcollection) so programs can be filtered across all
 * universities. `id` is `{universityId}--{programSlug}`, deterministic and
 * unique. `tuitionPerYear` is in the currency named by `tuitionCurrency`.
 */
export interface Program {
  applicationUrl: string;
  createdAt: string;
  durationMonths: number;
  fieldOfStudyIds: string[];
  id: string;
  intakeDates: string[];
  isSampleData: boolean;
  language: string;
  lastVerifiedAt: string;
  level: StudyLevel;
  name: LocalizedText;
  requirements: LocalizedText;
  status: PublicationStatus;
  tuitionCurrency: string;
  tuitionPerYear: number;
  universityId: string;
  updatedAt: string;
}

/**
 * A scholarship listing. Stored in `scholarships/{slug}`; `id` is the
 * kebab-case slug used in /bourses/[slug].
 *
 * Field notes:
 * - `applicationSteps` and `requiredDocuments` are ordered: index 0 is first.
 * - `amount` is free text because funders express amounts in many shapes
 *   (monthly stipend, lump sum, tuition waiver).
 * - `deadline` and `openingDate` are `YYYY-MM-DD`, or null when the funder
 *   has not announced them.
 * - `isSampleData` marks demo records; `sourceUrl` is the official source.
 * - `coverage` is the funder's own wording; `coverageItems` is the same
 *   information as checkboxes for filters and the coverage checklist.
 * - `ageLimits`, `minimumAverage` (out of 20, null when none),
 *   `workExperienceYears` (0 when none) and `languageRequirements` are the
 *   structured criteria the frontend checks against the student's profile
 *   to show "Tu remplis les critères" / "Il te manque…" / "Hors critères".
 * - `universityIds` lists the universities the scholarship is tied to;
 *   empty means any university in `destinationCountryCodes`.
 * - `missingFields`, `dataOrigin`, `verification` and `lastScrapedAt` work as
 *   on University; `lastVerifiedAt` is null while `unverified`.
 */
export interface Scholarship {
  ageLimits: AgeLimits;
  amount?: LocalizedText;
  applicantRoute: ApplicantRoute;
  applicationSteps: LocalizedText[];
  applicationUrl: string;
  coverage: LocalizedText;
  coverageItems: CoverageItem[];
  createdAt: string;
  dataOrigin: DataOrigin;
  deadline: string | null;
  destinationCountryCodes: string[];
  eligibility: LocalizedText;
  fieldOfStudyIds: string[];
  funder: string;
  fundingType: FundingType;
  id: string;
  isSampleData: boolean;
  languageRequirements: LanguageRequirement[];
  lastScrapedAt: string | null;
  lastVerifiedAt: string | null;
  levels: StudyLevel[];
  minimumAverage: number | null;
  missingFields: string[];
  monthlyStipend: MoneyAmount | null;
  name: LocalizedText;
  openToTogolese: OpenToTogolese;
  openingDate: string | null;
  requiredDocuments: LocalizedText[];
  sourceUrl: string;
  status: PublicationStatus;
  universityIds: string[];
  updatedAt: string;
  verification: VerificationStatus;
  workExperienceYears: number;
}

/**
 * A how-to article. Stored in `guides/{slug}`; `id` is the kebab-case slug
 * used in /guides/[slug]. `content` is Markdown.
 */
export interface Guide {
  category: GuideCategory;
  content: LocalizedText;
  createdAt: string;
  id: string;
  status: PublicationStatus;
  title: LocalizedText;
  updatedAt: string;
}

/**
 * A Fiamo team member with admin access. Stored in `adminUsers/{uid}`; `id`
 * is the Firebase Auth UID. Written only by the backend (see
 * backend/test/grant-admin-role.ts), never by clients.
 */
export interface AdminUser {
  createdAt: string;
  email: string;
  id: string;
  role: AdminRole;
}

/**
 * Successful body of every FIAMO HTTP endpoint.
 */
export interface ApiSuccessResponse<T> {
  data: T;
  ok: true;
}

/**
 * Failure body of every FIAMO HTTP endpoint. `error` is a short,
 * human-readable reason; `correlationId` lets support find the request's logs.
 */
export interface ApiErrorResponse {
  correlationId: string;
  error: string;
  ok: false;
}

/**
 * Body of every FIAMO HTTP endpoint, discriminated on `ok`.
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Health report returned by the backend health-check endpoint when the
 * backend and Firestore are both reachable. `firestoreLatencyMs` is the
 * duration of one Firestore read round-trip.
 */
export interface HealthStatus {
  checkedAt: string;
  firestoreLatencyMs: number;
}

/**
 * Backend-only. Outcome of a `core*` function or a request-validation step,
 * discriminated on `ok`. On failure, `status` is the HTTP status the request
 * should be answered with and `error` is the client-facing reason.
 */
export type OperationResult<T> =
  { data: T; ok: true } | { error: string; ok: false; status: number };

/**
 * Backend-only. The caller of a request, built by the request validator from
 * a verified Firebase Auth ID token. `isAdmin` mirrors the `admin` custom
 * claim. `email` is null for accounts without an email address.
 */
export interface AuthenticatedUser {
  email: string | null;
  isAdmin: boolean;
  uid: string;
}

/**
 * Backend-only. Comparison operators accepted by the generic Firestore query
 * helper; a mirror of Firestore's WhereFilterOp, kept here
 * so this file does not depend on firebase-admin.
 */
export type FirestoreFilterOperator =
  | "!="
  | "<"
  | "<="
  | "=="
  | ">"
  | ">="
  | "array-contains"
  | "array-contains-any"
  | "in"
  | "not-in";

/**
 * Backend-only. One `where` clause for the generic Firestore query helper.
 */
export interface FirestoreQueryFilter {
  field: string;
  operator: FirestoreFilterOperator;
  value: unknown;
}

/**
 * Backend-only. Optional ordering and limit for the generic Firestore query
 * helper. Ordering on a field other than the filtered ones may require a
 * composite index in firestore.indexes.json.
 */
export interface FirestoreQueryOptions {
  limit?: number;
  orderBy?: { direction: "asc" | "desc"; field: string };
}

/**
 * The fields of a University that the list pages, filters and eligibility
 * badges need. Sent in bulk inside CatalogueSnapshot, so it leaves out long
 * text (description, admission requirements) to keep the payload light on
 * slow mobile data; the full University comes from the detail endpoint.
 */
export type UniversitySummary = Pick<
  University,
  | "acceptsInternationalStudents"
  | "applicationFee"
  | "applicationFeeKnown"
  | "applicationPlatform"
  | "city"
  | "countryCode"
  | "estimatedTuitionXofPerYear"
  | "feeWaiverPossible"
  | "financialAidPolicy"
  | "id"
  | "institutionType"
  | "isSampleData"
  | "languageRequirements"
  | "languagesOfInstruction"
  | "levels"
  | "name"
  | "photo"
  | "preparatoryYearForBac"
  | "verification"
>;

/**
 * The fields of a Scholarship that the list pages, filters and eligibility
 * badges need, sent in bulk inside CatalogueSnapshot. Long text (eligibility,
 * steps, documents) comes from the detail endpoint.
 */
export type ScholarshipSummary = Pick<
  Scholarship,
  | "ageLimits"
  | "applicantRoute"
  | "coverageItems"
  | "deadline"
  | "destinationCountryCodes"
  | "fieldOfStudyIds"
  | "funder"
  | "fundingType"
  | "id"
  | "isSampleData"
  | "languageRequirements"
  | "levels"
  | "minimumAverage"
  | "monthlyStipend"
  | "name"
  | "openToTogolese"
  | "universityIds"
  | "verification"
  | "workExperienceYears"
>;

/**
 * Everything the public site needs to list, search, filter and score all
 * published listings, in one download. Built by the backend whenever
 * published content changes and served by `handleGetCatalogue`; the frontend
 * caches it and filters on the device. Holds published listings only.
 */
export interface CatalogueSnapshot {
  countries: Country[];
  fieldsOfStudy: FieldOfStudy[];
  generatedAt: string;
  guides: Pick<Guide, "category" | "id" | "title">[];
  scholarships: ScholarshipSummary[];
  universities: UniversitySummary[];
}

/**
 * Query of the detail endpoints (`handleGetUniversity`, `handleGetScholarship`,
 * `handleGetGuide`): the listing's document ID, passed as `?id=`.
 */
export interface DetailQuery {
  id: string;
}

/**
 * Query of `handleGetCountry`: the ISO 3166-1 alpha-2 code, passed as `?code=`.
 */
export interface CountryQuery {
  code: string;
}

/**
 * Response of `handleGetUniversity`: the full university, its programs, its
 * country (for the country rules and living cost) and the published
 * scholarships that can fund it (tied to it, or open to any university in
 * its country at one of its levels).
 */
export interface UniversityDetail {
  country: Country;
  programs: Program[];
  scholarships: ScholarshipSummary[];
  university: University;
}

/**
 * Response of `handleGetScholarship`: the full scholarship, the countries it
 * applies to, and the published universities it can fund (its
 * `universityIds`, or universities in its countries at its levels, capped by
 * the backend).
 */
export interface ScholarshipDetail {
  countries: Country[];
  scholarship: Scholarship;
  universities: UniversitySummary[];
}

/**
 * Response of `handleGetCountry`: the country and how many published
 * listings it has.
 */
export interface CountryDetail {
  country: Country;
  scholarshipCount: number;
  universityCount: number;
}

/**
 * Backend-only. Which fields a scraped listing must have before it is
 * published (shown with the "Non vérifié" badge); anything less stays
 * `draft`. Scholarship: a deadline, at least one level and an official
 * application URL. University: a city, the official website, an
 * international admissions URL and `acceptsInternationalStudents` true.
 * The value is the list of required field names per listing kind.
 */
export interface DiscoveryPublicationRule {
  scholarship: (keyof Scholarship)[];
  university: (keyof University)[];
}

/**
 * Backend-only. What a discovery source lists: universities (a registry such
 * as ROR or a national list) or scholarships (a funder's directory).
 */
export type DiscoverySourceKind =
  "scholarship_directory" | "university_registry";

/**
 * Backend-only. A registered list the discovery system reads on a schedule.
 * Stored in `discoverySources/{id}`. `parserKey` names the parser that
 * understands the source's pages. `cursor` is where the last run stopped,
 * null when the next run starts from the beginning (§20.1).
 */
export interface DiscoverySource {
  countryCodes: string[];
  createdAt: string;
  cursor: string | null;
  enabled: boolean;
  id: string;
  kind: DiscoverySourceKind;
  lastRunAt: string | null;
  name: string;
  parserKey: string;
  startUrl: string;
  updatedAt: string;
}

/**
 * Backend-only. What a crawl task fetches: a page of a discovery source, a
 * page of a university's own site found during refresh (stage 2), or one
 * step of the university photo lookup (ROR record, Wikidata item, Commons
 * file page).
 */
export type CrawlTaskKind =
  | "source_page"
  | "university_admissions_page"
  | "university_home"
  | "university_photo_page"
  | "university_programs_page"
  | "university_scholarship_page";

/**
 * Backend-only. Lifecycle of a crawl task. `skipped_robots` means the
 * site's robots.txt disallows the URL, so it was never fetched.
 */
export type CrawlTaskStatus =
  "done" | "failed" | "pending" | "processing" | "skipped_robots";

/**
 * Backend-only. One page to fetch, written by a scheduled function and
 * processed in batches by a scheduled worker that spaces requests to the
 * same host and stops before its time budget runs out (§20.1), so thousands
 * of queued pages never hit sites all at once. Stored in `crawlTasks/{id}`,
 * `id` a hash of `kind` and `url` so the same page is never queued twice. `contentHash` is the hash of the last fetched body,
 * used to skip unchanged pages; `universityId` is set for stage-2 tasks.
 */
export interface CrawlTask {
  attempts: number;
  contentHash: string | null;
  createdAt: string;
  error: string | null;
  id: string;
  kind: CrawlTaskKind;
  parserKey: string;
  sourceId: string | null;
  status: CrawlTaskStatus;
  universityId: string | null;
  updatedAt: string;
  url: string;
}

/**
 * Backend-only. A university found by discovery, before its own site has
 * been read. Stored in `universityCandidates/{id}`, `id` built from the
 * website domain exactly like University.id, so a candidate and its
 * listing share an ID. Refresh (stage 2) reads `websiteUrl` and creates or
 * updates the matching University.
 */
export interface UniversityCandidate {
  city: string | null;
  countryCode: string;
  discoveredAt: string;
  id: string;
  lastEnrichedAt: string | null;
  name: string;
  rorId: string | null;
  sourceIds: string[];
  websiteUrl: string;
}
