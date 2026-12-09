import type {
  ApplicationPlatform,
  Country,
  CrawlTask,
  University,
  UniversityCandidate,
} from "../../../../../../shared/shared-interfaces";
import {
  COLLECTIONS,
  COUNTRY_CODES,
  PUBLICATION_STATUS,
} from "../../../../constants";
import { setDocument } from "../../../../utils/firestore-documents";
import { logInfo, logWarn } from "../../../../utils/logger";
import { markCatalogueDirty } from "../../../helpers/catalogue-state";
import { toUniversitySummary } from "../../../helpers/listing-summaries";
import type { ParseContext, UniversityFacts } from "../parsers/parse-page";
import { changesCatalogue } from "./catalogue-impact";
import { evaluateUniversityPublication } from "./evaluate-publication";
import { mergeFacts } from "./merge-facts";

/**
 * Fields a University gets from its candidate and the current time when it
 * is first created; everything else starts unknown.
 */
type UniversityIdentityField =
  | "applicationPlatform"
  | "city"
  | "countryCode"
  | "createdAt"
  | "id"
  | "lastScrapedAt"
  | "missingFields"
  | "name"
  | "sourceUrl"
  | "status"
  | "tuitionRange"
  | "updatedAt"
  | "websiteUrl";

/**
 * Starting values of a scraped University's fields before any page is read.
 * They are the "unknown" placeholders evaluateUniversityPublication counts
 * as missing: nothing here is a claim about the university.
 */
const UNKNOWN_UNIVERSITY_FIELDS: Omit<University, UniversityIdentityField> = {
  acceptsInternationalStudents: false,
  admissionRequirements: { fr: "" },
  applicationFee: null,
  applicationFeeKnown: false,
  dataOrigin: "scraped",
  description: { fr: "" },
  estimatedTuitionXofPerYear: null,
  feeWaiverPossible: false,
  financialAidPolicy: "unknown",
  institutionType: "unknown",
  internationalAdmissionsUrl: null,
  isSampleData: false,
  languageRequirements: [],
  languagesOfInstruction: [],
  lastVerifiedAt: null,
  levels: [],
  preparatoryYearForBac: false,
  scholarshipPageUrl: null,
  verification: "unverified",
};

/**
 * Placeholder platform for a new university outside France; never detected,
 * so it counts as missing. The contract has no "unknown" platform.
 */
const UNKNOWN_PLATFORM: ApplicationPlatform = "direct";

/**
 * Études en France is mandatory for Togolese applicants to France, a
 * country rule, so French universities start with it.
 */
const FRANCE_PLATFORM: ApplicationPlatform = "campus_france";

/**
 * Data origin of listings the crawler must never overwrite.
 */
const MANUAL_ORIGIN = "manual";

/**
 * Input of applyUniversityFacts.
 */
interface ApplyUniversityInput {
  context: ParseContext;
  facts: UniversityFacts;
  task: CrawlTask;
}

/**
 * Writes what a page established about the task's university. The first
 * time, the University is created from its candidate with every other field
 * unknown. Facts are merged (see mergeFacts), the yearly tuition in FCFA is
 * derived, `missingFields` and `status` are recomputed from the
 * publication rule (published or draft), and `lastScrapedAt` is stamped.
 * The catalogue is marked dirty when the public view changed.
 *
 * Skipped, with a log line: tasks without a university, manually entered
 * universities (never overwritten), and universities without a candidate.
 * Firestore errors propagate.
 */
export async function applyUniversityFacts(
  input: ApplyUniversityInput,
): Promise<void> {
  const { context, facts, task } = input;
  const reason = skipReason(task, context);
  if (reason !== null) {
    logWarn(applyUniversityFacts.name, "university facts not applied", {
      reason,
      taskId: task.id,
    });
    return;
  }
  const base = context.university ?? newUniversity(context);
  const now = new Date().toISOString();
  const merged = mergeFacts(base, facts);
  await writeUniversity(
    finalizeUniversity(merged, context.country, now),
    context.university,
  );
}

/**
 * Why the facts must not or cannot be applied, or null when they can.
 */
function skipReason(task: CrawlTask, context: ParseContext): string | null {
  if (task.universityId === null) return "task has no university";
  if (context.university?.dataOrigin === MANUAL_ORIGIN) {
    return "manual listing, never overwritten by scraping";
  }
  if (context.university === null && context.candidate === null) {
    return "no candidate to create the university from";
  }
  return null;
}

/**
 * Writes the university and marks the catalogue dirty when its public
 * view changed.
 */
async function writeUniversity(
  next: University,
  before: University | null,
): Promise<void> {
  await setDocument(COLLECTIONS.universities, next);
  logInfo(writeUniversity.name, "university written", {
    id: next.id,
    missingFields: next.missingFields,
    status: next.status,
  });
  if (
    changesCatalogue({ after: next, before, summarize: toUniversitySummary })
  ) {
    await markCatalogueDirty(`university ${next.id} changed`);
  }
}

/**
 * A brand-new scraped University for the context's candidate, with every
 * unknown field at its placeholder. Only called when skipReason confirmed
 * the candidate exists.
 */
function newUniversity(context: ParseContext): University {
  const candidate = context.candidate as UniversityCandidate;
  const now = new Date().toISOString();
  const isFrance = candidate.countryCode === COUNTRY_CODES.france;
  return {
    ...UNKNOWN_UNIVERSITY_FIELDS,
    ...candidateFields(candidate),
    applicationPlatform: isFrance ? FRANCE_PLATFORM : UNKNOWN_PLATFORM,
    createdAt: now,
    lastScrapedAt: null,
    missingFields: [],
    status: PUBLICATION_STATUS.draft,
    tuitionRange: { currency: context.country?.currencyCode ?? "" },
    updatedAt: now,
  };
}

/**
 * The University fields copied from its candidate.
 */
function candidateFields(
  candidate: UniversityCandidate,
): Pick<
  University,
  "city" | "countryCode" | "id" | "name" | "sourceUrl" | "websiteUrl"
> {
  return {
    city: candidate.city ?? "",
    countryCode: candidate.countryCode,
    id: candidate.id,
    name: candidate.name,
    sourceUrl: candidate.websiteUrl,
    websiteUrl: candidate.websiteUrl,
  };
}

/**
 * Derives the FCFA tuition, stamps the scrape, and recomputes
 * `missingFields` and `status`.
 */
function finalizeUniversity(
  merged: University,
  country: Country | null,
  now: string,
): University {
  const stamped: University = {
    ...merged,
    estimatedTuitionXofPerYear: estimateTuitionXof(merged, country),
    lastScrapedAt: now,
    updatedAt: now,
  };
  const verdict = evaluateUniversityPublication(stamped);
  const status = verdict.publishable
    ? PUBLICATION_STATUS.published
    : PUBLICATION_STATUS.draft;
  return { ...stamped, missingFields: verdict.missingFields, status };
}

/**
 * The lowest yearly tuition converted to FCFA with the country's rate, or
 * the stored value when the range has no minimum or is in another currency
 * than the country's (no rate is known for it).
 */
function estimateTuitionXof(
  university: University,
  country: Country | null,
): number | null {
  const { currency, min } = university.tuitionRange;
  if (
    min === undefined ||
    country === null ||
    currency !== country.currencyCode
  ) {
    return university.estimatedTuitionXofPerYear;
  }
  return Math.round(min * country.xofPerCurrencyUnit);
}
