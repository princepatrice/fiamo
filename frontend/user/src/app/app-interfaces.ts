import type { Signal } from "@angular/core";
import type { ENDPOINTS } from "@shared/endpoints";
import type {
  ApplicantRoute,
  ApplicationPlatform,
  CatalogueSnapshot,
  Country,
  CountryDetail,
  CoverageItem,
  FieldOfStudy,
  FundingType,
  Guide,
  GuideCategory,
  HealthStatus,
  InstitutionType,
  LanguageRequirement,
  LanguageTestKind,
  OpenToTogolese,
  ScholarshipDetail,
  StudyLevel,
  UniversityDetail,
} from "@shared/shared-interfaces";

/**
 * Key of a public endpoint in the shared ENDPOINTS registry.
 */
export type EndpointName = keyof typeof ENDPOINTS;

/**
 * The `data` type each endpoint returns inside its ApiResponse, as
 * documented in shared/endpoints.ts. Order follows the registry.
 */
export interface EndpointPayloads {
  getCatalogue: CatalogueSnapshot;
  getCountry: CountryDetail;
  getGuide: Guide;
  getScholarship: ScholarshipDetail;
  getUniversity: UniversityDetail;
  healthCheck: HealthStatus;
}

/**
 * Public Firebase web client configuration. Not a secret: it identifies the
 * project to browser SDKs. Consumed only by the environment files today.
 */
export interface FirebaseWebConfig {
  apiKey: string;
  appId: string;
  authDomain: string;
  messagingSenderId: string;
  projectId: string;
  storageBucket: string;
}

/**
 * Build-time settings, one object per environment file.
 * `apiBaseUrl` is the Cloud Functions origin endpoint names are appended to;
 * `useSampleData` serves the fictional sample catalogue instead of HTTP;
 * `debug` enables verbose browser logs (§13.8).
 */
export interface AppEnvironment {
  apiBaseUrl: string;
  debug: boolean;
  firebase: FirebaseWebConfig;
  production: boolean;
  useSampleData: boolean;
}

/**
 * Interface language of the site. French is the default and lives at the
 * root; English lives under `/en/`.
 */
export type SiteLanguage = "en" | "fr";

/**
 * The student's teaching-language preference from the profile wizard.
 */
export type TeachingLanguagePreference = "any" | "en" | "fr";

/**
 * The no-login student profile, saved in localStorage only.
 *
 * Field notes: `average` is out of 20, 0 meaning "prefer not to say";
 * `budgetXof` is the yearly budget in FCFA, where 0 means "a full scholarship
 * is required" and -1 means "no limit"; `englishBand` approximates an IELTS
 * band (0 means no English yet); `heldCertificates` lists the language
 * certificates already held at the wizard's thresholds (TCF/DELF B2+,
 * German B1+, HSK 4+); empty `countryCodes` / `fieldIds` mean "any".
 */
export interface StudentProfile {
  age: number;
  average: number;
  budgetXof: number;
  countryCodes: string[];
  englishBand: number;
  fieldIds: string[];
  heldCertificates: LanguageTestKind[];
  level: StudyLevel;
  teachingLanguage: TeachingLanguagePreference;
  workExperienceYears: number;
}

/**
 * The wizard's working copy of a profile: identical to StudentProfile except
 * that the level may still be unanswered.
 */
export type ProfileDraft = Omit<StudentProfile, "level"> & {
  level: StudyLevel | null;
};

/**
 * Outcome of one eligibility criterion: `ok` met, `miss` something the
 * student can still obtain or must confirm, `no` cannot be met.
 */
export type CriterionStatus = "miss" | "no" | "ok";

/**
 * One eligibility criterion checked against the student's profile,
 * discriminated on `kind`. Each kind carries the listing value it was
 * checked against so the UI can show it ("29 ans", "IELTS 6.5").
 * For `budget`, `costXof` is null when tuition is unknown and
 * `overBudgetXof` is how far the cost exceeds the budget.
 */
export type Criterion =
  | { kind: "age"; maxAge: number; status: CriterionStatus }
  | { kind: "average"; minimum: number; status: CriterionStatus }
  | {
      costXof: number | null;
      fullScholarshipOnly: boolean;
      kind: "budget";
      needBlind: boolean;
      overBudgetXof: number;
      status: CriterionStatus;
    }
  | { fundingType: FundingType; kind: "fullFunding"; status: CriterionStatus }
  | { kind: "internationalStudents"; status: CriterionStatus }
  | {
      kind: "language";
      requirements: LanguageRequirement[];
      status: CriterionStatus;
    }
  | { kind: "level"; levels: StudyLevel[]; status: CriterionStatus }
  | { kind: "preparatoryYear"; status: CriterionStatus }
  | {
      kind: "togolese";
      openToTogolese: OpenToTogolese;
      status: CriterionStatus;
    }
  | { kind: "workExperience"; status: CriterionStatus; years: number };

/**
 * The discriminant of Criterion, used to key labels and formatters.
 */
export type CriterionKind = Criterion["kind"];

/**
 * A criterion rendered as text: `label` names it, `value` is the listing's
 * requirement, `short` is the wording used after "Il te manque :".
 */
export interface CriterionText {
  label: string;
  short: string;
  value: string;
}

/**
 * State of an asynchronous load shown by a page, discriminated on `status`.
 * On error, `correlationId` is the backend's request reference when the
 * backend answered, null for network failures.
 */
export type LoadState<T> =
  | { status: "loading" }
  | { data: T; status: "ready" }
  | { correlationId: string | null; message: string; status: "error" };

/**
 * Sort orders of the scholarship list.
 */
export type ScholarshipSort = "deadline" | "match";

/**
 * Every scholarship filter. Empty strings mean "any"; `stillOpen` hides
 * passed deadlines; `closingSoon` keeps deadlines within 30 days;
 * `onlyCompatible` hides listings whose verdict is "Hors critères".
 */
export interface ScholarshipFilters {
  applicantRoute: ApplicantRoute | "";
  closingSoon: boolean;
  countryCode: string;
  fundingType: FundingType | "";
  level: StudyLevel | "";
  noLanguageTest: boolean;
  onlyCompatible: boolean;
  onlyTogolese: boolean;
  query: string;
  sort: ScholarshipSort;
  stillOpen: boolean;
}

/**
 * Every university filter. `maxBudgetXof` is -1 for "no limit";
 * `teachingLanguage` is an ISO 639-1 code or "" for any;
 * `supportAvailable` keeps fee waivers and institutional aid.
 */
export interface UniversityFilters {
  countryCode: string;
  directEntry: boolean;
  maxBudgetXof: number;
  noApplicationFee: boolean;
  noLanguageTest: boolean;
  supportAvailable: boolean;
  teachingLanguage: string;
}

/**
 * Groups of the command-palette search results, in display order.
 */
export type SearchGroup =
  "countries" | "guides" | "scholarships" | "universities";

/**
 * One searchable item of the command palette. `hay` is the precomputed
 * normalized text every query word is matched against; `link` is a router
 * command array already localized; `countryCode` picks the thumbnail scene
 * (null for guides); `daysLeft` is set for open scholarships.
 */
export interface SearchEntry {
  countryCode: string | null;
  daysLeft: number | null;
  group: SearchGroup;
  hay: string;
  id: string;
  link: string[];
  subtitle: string;
  title: string;
}

/**
 * A run of guide text, bold or not, produced by the Markdown parser.
 */
export interface MarkdownSpan {
  bold: boolean;
  text: string;
}

/**
 * One block of a guide rendered from Markdown without innerHTML.
 */
export type MarkdownBlock =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { items: MarkdownSpan[][]; kind: "list"; ordered: boolean }
  | { kind: "paragraph"; spans: MarkdownSpan[] };

/**
 * A university with what a scholarship leaves to pay there per year, in
 * FCFA; both amounts are null when the tuition is unknown.
 */
export interface PathwayRow {
  remainingXof: number | null;
  totalXof: number | null;
  university: UniversityPathwayTarget;
}

/**
 * The university fields the pathway computation reads.
 */
export interface UniversityPathwayTarget {
  city: string;
  countryCode: string;
  estimatedTuitionXofPerYear: number | null;
  id: string;
  name: string;
}

/**
 * Colours of a country's paper-cut scene: sky top, sky bottom, back hill,
 * front hill (order carries meaning), plus the CSS background of its flag.
 */
export interface CountryArt {
  flag: string;
  sky: readonly [string, string, string, string];
}

/**
 * One ellipse of a paper cloud, in SVG user units.
 */
export interface EllipseModel {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/**
 * Geometry of one paper-cut country scene, computed by a pure helper and
 * drawn by SceneComponent.
 */
export interface SceneModel {
  backHill: string;
  clouds: EllipseModel[];
  frontHill: string;
  gradientId: string;
  height: number;
  landmarkHref: string;
  landmarkSize: number;
  landmarkX: number;
  landmarkY: number;
  sky: readonly [string, string, string, string];
  sunR: number;
  sunX: number;
  sunY: number;
}

/**
 * A landmark stop on the home hero road.
 */
export interface RoadStop {
  code: string;
  first: boolean;
  label: string;
  size: number;
  x: number;
  y: number;
}

/**
 * An SVG path outline with its fill colour.
 */
export interface PaintedPath {
  d: string;
  fill: string;
}

/**
 * Geometry of the home hero road for one measured width and height.
 * `hills` are drawn back to front.
 */
export interface RoadModel {
  birds: string[];
  clouds: EllipseModel[];
  height: number;
  hills: PaintedPath[];
  path: string;
  stops: RoadStop[];
  sunR: number;
  sunX: number;
  sunY: number;
  width: number;
}

/**
 * A choice button of the profile wizard: its value and label, with an
 * optional second line.
 */
export interface WizardChoice<T> {
  hint: string;
  label: string;
  value: T;
}

/**
 * Lookups needed to turn a profile into readable chips: countries and
 * fields by id, and the language to name them in.
 */
export interface ProfileChipLookups {
  countries: Map<string, Country>;
  fields: Map<string, FieldOfStudy>;
  language: SiteLanguage;
}

/**
 * Every interface string of the site, one object per language
 * (i18n/dictionary-fr.ts and i18n/dictionary-en.ts), read through
 * I18nService.t(). Functions build strings that embed numbers or names.
 */
export interface Dictionary {
  about: string;
  aboutData: string;
  aboutDataTitle: string;
  aboutDisclaimer: string;
  aboutDisclaimerTitle: string;
  aboutLead: string;
  aboutMission: string;
  aboutPrivacy: string;
  aboutPrivacyTitle: string;
  admissionRequirements: string;
  admissionsPage: string;
  ageDecrease: string;
  ageIncrease: string;
  ageLabel: string;
  allCountries: string;
  allFields: string;
  amount: string;
  any: string;
  anyLevel: string;
  anywhere: string;
  applicant: string;
  applicantLabels: Record<ApplicantRoute, string>;
  applicationFee: string;
  applicationPlatform: string;
  averageLabels: Record<StudyLevel, string>;
  backToGuides: string;
  backToScholarships: string;
  backToUniversities: string;
  bestPathway: string;
  budgetFull: string;
  budgetFullHint: string;
  budgetNoLimit: string;
  budgetNoLimitHint: string;
  budgetPerYear: string;
  budgetUpTo: (amount: string) => string;
  clearProfile: string;
  close: string;
  closingSoon: string;
  closingSoonFilter: string;
  compatibleOnly: string;
  costOfLiving: string;
  costUnknown: string;
  countScholarships: (count: number) => string;
  countUniversities: (count: number) => string;
  countryGuide: string;
  countryLead: (name: string) => string;
  countryRules: (name: string) => string;
  countryScholarships: string;
  countryUniversities: string;
  coverage: string;
  coverageLabels: Record<CoverageItem, string>;
  criterionLabels: Record<CriterionKind, string>;
  ctaLead: string;
  ctaTitle: string;
  daysLeft: (days: number) => string;
  deadline: string;
  description: string;
  destinations: string;
  directEntry: string;
  documents: string;
  documentsProgress: (done: number, total: number) => string;
  durationMonths: (months: number) => string;
  editProfile: string;
  eligibilityPrompt: string;
  eligibleMiss: string;
  eligibleNo: string;
  eligibleOk: string;
  englishBasic: string;
  englishGood: string;
  englishLevelLabel: string;
  englishNone: string;
  englishVeryGood: string;
  errorReference: (id: string) => string;
  estimatedCostPerYear: string;
  estimatedTotal: string;
  experienceLabel: string;
  expired: string;
  featuredTitle: string;
  feeUnknown: string;
  feeWaiver: string;
  fields: string;
  filterApplicant: string;
  filterCountry: string;
  filterFunding: string;
  filterLevel: string;
  filterSearch: string;
  filterTeachingLanguage: string;
  finding: string;
  footerAbout: string;
  footerContact: string;
  footerDisclaimer: string;
  forYouLead: string;
  forYouTitle: string;
  forYouUniversities: string;
  foundSummary: (eligible: number, missing: number) => string;
  foundTitle: (scholarships: number, universities: number) => string;
  free: string;
  funder: string;
  fundingFull: string;
  fundingPartial: string;
  groupLabels: Record<SearchGroup, string>;
  guideCategoryLabels: Record<GuideCategory, string>;
  guidesHomeTitle: string;
  guidesLead: string;
  guidesTitle: string;
  heldGerman: string;
  heldHsk: string;
  heldLabel: string;
  heldTcf: string;
  heroLead: string;
  heroPlaceholder: string;
  heroTitle: string;
  howApply: string;
  howApplyText: string;
  howFind: string;
  howFindText: string;
  howPrepare: string;
  howPrepareText: string;
  howTitle: string;
  insteadOf: string;
  institutionLabels: Record<InstitutionType, string>;
  intake: string;
  languageNames: Record<string, string>;
  languageSwitch: string;
  languageTest: string;
  languageTests: string;
  lastVerified: (date: string) => string;
  later: string;
  levelAfter: Record<StudyLevel, string>;
  levelLabels: Record<StudyLevel, string>;
  levels: string;
  livingCost: string;
  loadError: string;
  loadMore: string;
  loading: string;
  mandatoryProcedure: string;
  matchTitle: (score: number) => string;
  maxAgeValue: (age: number) => string;
  maxBudget: string;
  missAid: string;
  missAverage: (minimum: number) => string;
  missCostUnknown: string;
  missExperience: (years: number) => string;
  missFullFunding: string;
  missOverBudget: (amount: string) => string;
  missPrep: string;
  missTogolese: string;
  monthlyStipend: string;
  myProfile: string;
  navAbout: string;
  navGuides: string;
  navHome: string;
  navMain: string;
  navScholarships: string;
  navUniversities: string;
  needBlind: string;
  needBlindNote: string;
  next: string;
  noApplicationFee: string;
  noDeadline: string;
  noLanguageTest: string;
  noPathway: string;
  noProgrammes: string;
  noResults: string;
  noScholarshipsForUniversity: string;
  noSearchResults: (query: string) => string;
  none: string;
  noneForYou: string;
  notFound: string;
  notSure: string;
  officialSite: string;
  officialSource: string;
  onlyTogolese: string;
  orWord: string;
  paletteHint: string;
  palettePlaceholder: string;
  perMonth: string;
  perYear: string;
  photoBy: string;
  photoFromOfficialSite: string;
  photoWikimedia: string;
  platformLabels: Record<ApplicationPlatform, string>;
  popularCountries: string;
  possibleUniversities: string;
  prefEither: string;
  prefEnglish: string;
  prefFrench: string;
  preferNotSay: string;
  prepNote: string;
  prepRequired: string;
  prepValue: string;
  previous: string;
  privacy: string;
  programmes: string;
  proofOfFunds: string;
  remainingPerYear: string;
  reset: string;
  resultsScholarships: (count: number) => string;
  resultsUniversities: (count: number) => string;
  retry: string;
  sampleGuideNote: string;
  sampleLinkDisabled: string;
  sampleModeNote: string;
  sampleTag: string;
  scholarshipsForUniversity: string;
  scholarshipsLead: string;
  scholarshipsTitle: string;
  search: string;
  searchShortcut: string;
  searchSubmit: string;
  seeAll: string;
  seeRecommendations: string;
  seeResults: string;
  seoAboutDescription: string;
  seoGuidesDescription: string;
  seoHomeDescription: string;
  seoScholarshipsDescription: string;
  seoUniversitiesDescription: string;
  showingOf: (shown: number, total: number) => string;
  siteNote: string;
  skipToContent: string;
  sortBy: string;
  sortDeadline: string;
  sortMatch: string;
  start: string;
  stepOf: (step: number, total: number) => string;
  steps: string;
  stillOpen: string;
  suggestions: string;
  supportAvailable: string;
  tagline: string;
  teachingLanguage: string;
  teachingLanguageLabel: string;
  testLabels: Record<LanguageTestKind, string>;
  togoleseCheck: string;
  togoleseNo: string;
  togoleseYes: string;
  tuition: string;
  universitiesLead: string;
  universitiesTitle: string;
  valueInternationalNo: string;
  visa: string;
  wBackgroundHint: string;
  wBackgroundTitle: string;
  wBudgetHint: string;
  wBudgetTitle: string;
  wCountriesTitle: string;
  wFieldsTitle: string;
  wLanguagesHint: string;
  wLanguagesTitle: string;
  wLevelHint: string;
  wLevelTitle: string;
  wMultiHint: string;
  whoCanApply: string;
  wizardWelcome: string;
  wizardWelcomeText: string;
  yearsOld: string;
  yearsValue: (years: number) => string;
  yourEligibility: string;
}

/**
 * A country with how many listings the catalogue holds for it; used by the
 * home "Pays populaires" tiles and the country page.
 */
export interface CountryListingCount {
  country: Country;
  scholarships: number;
  universities: number;
}

/**
 * A page's remote load: its state, and a retry that reloads with the same
 * parameters. Returned by loadDetail.
 */
export interface DetailLoader<T> {
  retry: () => void;
  state: Signal<LoadState<T>>;
}
