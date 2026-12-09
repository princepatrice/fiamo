import type { Scholarship } from "../../../../../../shared/shared-interfaces";
import { COLLECTIONS, PUBLICATION_STATUS } from "../../../../constants";
import {
  getDocuments,
  setDocuments,
} from "../../../../utils/firestore-documents";
import { logArrayInChunks, logInfo } from "../../../../utils/logger";
import { markCatalogueDirty } from "../../../helpers/catalogue-state";
import { toScholarshipSummary } from "../../../helpers/listing-summaries";
import { getLomeDate } from "../../../helpers/lome-date";
import type { ScholarshipFacts } from "../parsers/parse-page";
import { changesCatalogue } from "./catalogue-impact";
import { evaluateScholarshipPublication } from "./evaluate-publication";
import { mergeFacts } from "./merge-facts";

/**
 * Fields a Scholarship gets from its facts' identity and the current time
 * when first created; everything else starts unknown.
 */
type ScholarshipIdentityField =
  | "createdAt"
  | "id"
  | "lastScrapedAt"
  | "missingFields"
  | "sourceUrl"
  | "status"
  | "updatedAt";

/**
 * Starting values of a scraped Scholarship's fields before any page is
 * read: the "unknown" placeholders evaluateScholarshipPublication counts as
 * missing ("self", "partial" and 0 years included, since the contract has
 * no unknown value for them). Nothing here is a claim about the award.
 */
const UNKNOWN_SCHOLARSHIP_FIELDS: Omit<Scholarship, ScholarshipIdentityField> =
  {
    ageLimits: {},
    applicantRoute: "self",
    applicationSteps: [],
    applicationUrl: "",
    coverage: { fr: "" },
    coverageItems: [],
    dataOrigin: "scraped",
    deadline: null,
    destinationCountryCodes: [],
    eligibility: { fr: "" },
    fieldOfStudyIds: [],
    funder: "",
    fundingType: "partial",
    isSampleData: false,
    languageRequirements: [],
    lastVerifiedAt: null,
    levels: [],
    minimumAverage: null,
    monthlyStipend: null,
    name: { fr: "" },
    openToTogolese: "to_verify",
    openingDate: null,
    requiredDocuments: [],
    universityIds: [],
    verification: "unverified",
    workExperienceYears: 0,
  };

/**
 * Data origin of listings the crawler must never overwrite.
 */
const MANUAL_ORIGIN = "manual";

/**
 * One scholarship write: the stored version (null when new) and the version
 * to write.
 */
interface ScholarshipWrite {
  after: Scholarship;
  before: Scholarship | null;
}

/**
 * Creates or updates the scholarships a page described. Facts are merged
 * into the stored scholarship (or a new one with every field unknown),
 * then `missingFields` and `status` are recomputed: published when the
 * publication rule holds, expired instead when its deadline is before today
 * in Lomé, draft otherwise. Manually entered scholarships are never
 * overwritten. Marks the catalogue dirty when the public view changed.
 * Firestore errors propagate.
 */
export async function applyScholarshipFacts(
  factsList: readonly ScholarshipFacts[],
): Promise<void> {
  if (factsList.length === 0) return;
  const writes = await planWrites(factsList);
  await setDocuments(
    COLLECTIONS.scholarships,
    writes.map(({ after }) => after),
  );
  logArrayInChunks(
    applyScholarshipFacts.name,
    "scholarships written",
    writes.map(({ after }) => `${after.id} ${after.status}`),
  );
  const changed = writes.some(({ after, before }) =>
    changesCatalogue({ after, before, summarize: toScholarshipSummary }),
  );
  if (changed) await markCatalogueDirty("scraped scholarships changed");
}

/**
 * Reads the stored scholarships in one round-trip and plans each write,
 * leaving out (and logging) manual ones. Duplicate IDs: last facts win.
 */
async function planWrites(
  factsList: readonly ScholarshipFacts[],
): Promise<ScholarshipWrite[]> {
  const byId = new Map(factsList.map((facts) => [facts.id, facts]));
  const stored = await getDocuments<Scholarship>(COLLECTIONS.scholarships, [
    ...byId.keys(),
  ]);
  const manual = [...stored.values()].filter(
    (scholarship) => scholarship.dataOrigin === MANUAL_ORIGIN,
  );
  if (manual.length > 0) {
    logInfo(planWrites.name, "manual scholarships left untouched", {
      ids: manual.map(({ id }) => id),
    });
  }
  return [...byId.values()]
    .filter((facts) => stored.get(facts.id)?.dataOrigin !== MANUAL_ORIGIN)
    .map((facts) => planWrite(stored.get(facts.id) ?? null, facts));
}

/**
 * Merges facts into the stored or new scholarship and finalizes it.
 */
function planWrite(
  before: Scholarship | null,
  facts: ScholarshipFacts,
): ScholarshipWrite {
  const now = new Date().toISOString();
  const base = before ?? newScholarship(facts, now);
  const merged = {
    ...mergeFacts(base, facts),
    lastScrapedAt: now,
    updatedAt: now,
  };
  return { after: finalizeStatus(merged), before };
}

/**
 * A brand-new scraped Scholarship with every unknown field at its
 * placeholder.
 */
function newScholarship(facts: ScholarshipFacts, now: string): Scholarship {
  return {
    ...UNKNOWN_SCHOLARSHIP_FIELDS,
    createdAt: now,
    id: facts.id,
    lastScrapedAt: null,
    missingFields: [],
    sourceUrl: facts.sourceUrl,
    status: PUBLICATION_STATUS.draft,
    updatedAt: now,
  };
}

/**
 * Recomputes `missingFields` and `status` (published, expired or draft).
 */
function finalizeStatus(scholarship: Scholarship): Scholarship {
  const verdict = evaluateScholarshipPublication(scholarship);
  const deadline = scholarship.deadline;
  const status = !verdict.publishable
    ? PUBLICATION_STATUS.draft
    : deadline !== null && deadline < getLomeDate()
      ? PUBLICATION_STATUS.expired
      : PUBLICATION_STATUS.published;
  return { ...scholarship, missingFields: verdict.missingFields, status };
}
