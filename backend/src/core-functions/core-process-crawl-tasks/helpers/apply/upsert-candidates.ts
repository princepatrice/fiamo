import type { UniversityCandidate } from "../../../../../../shared/shared-interfaces";
import { COLLECTIONS } from "../../../../constants";
import {
  getDocuments,
  setDocuments,
} from "../../../../utils/firestore-documents";
import { logArrayInChunks, logInfo, logWarn } from "../../../../utils/logger";
import { slugify } from "../../../../utils/slugify";
import type { CandidateFacts } from "../parsers/parse-page";

/**
 * Prefix dropped from a website's host before it becomes an ID.
 */
const WWW_PREFIX = /^www\./;

/**
 * Input of mergeCandidate.
 */
interface MergeCandidateInput {
  existing: UniversityCandidate | undefined;
  facts: CandidateFacts;
  id: string;
  now: string;
  sourceId: string | null;
}

/**
 * Creates or updates the UniversityCandidate of each registry record. The
 * ID comes from the website's domain (`www.mcgill.ca` → `mcgill-ca`), so
 * the same university found by two sources is one candidate whose
 * `sourceIds` lists both. Records whose website has no usable host are
 * logged and skipped. Firestore errors propagate.
 */
export async function upsertCandidates(
  sourceId: string | null,
  factsList: readonly CandidateFacts[],
): Promise<void> {
  if (factsList.length === 0) return;
  const byId = indexById(factsList);
  const candidates = await mergeWithStored(byId, sourceId);
  await setDocuments(COLLECTIONS.universityCandidates, candidates);
  logArrayInChunks(upsertCandidates.name, "candidates upserted", [
    ...byId.keys(),
  ]);
  logInfo(upsertCandidates.name, "upsert finished", {
    sourceId: sourceId ?? "none",
  });
}

/**
 * Reads the stored candidates for every ID in one round-trip and merges
 * each record into its candidate.
 */
async function mergeWithStored(
  byId: ReadonlyMap<string, CandidateFacts>,
  sourceId: string | null,
): Promise<UniversityCandidate[]> {
  const existing = await getDocuments<UniversityCandidate>(
    COLLECTIONS.universityCandidates,
    [...byId.keys()],
  );
  const now = new Date().toISOString();
  return [...byId].map(([id, facts]) =>
    mergeCandidate({ existing: existing.get(id), facts, id, now, sourceId }),
  );
}

/**
 * Maps each record to its candidate ID, last record winning on duplicates,
 * and logs the records that have no usable website host.
 */
function indexById(
  factsList: readonly CandidateFacts[],
): Map<string, CandidateFacts> {
  const byId = new Map<string, CandidateFacts>();
  const skipped: string[] = [];
  for (const facts of factsList) {
    const id = candidateId(facts.websiteUrl);
    if (id === "") skipped.push(facts.websiteUrl);
    else byId.set(id, facts);
  }
  if (skipped.length > 0) {
    logWarn(indexById.name, "records without usable website skipped", {
      skipped,
    });
  }
  return byId;
}

/**
 * The candidate (and University) ID of a website: its host without
 * `www.`, dots turned into hyphens. "" when the URL has no host.
 */
function candidateId(websiteUrl: string): string {
  if (!URL.canParse(websiteUrl)) return "";
  const host = new URL(websiteUrl).hostname
    .toLowerCase()
    .replace(WWW_PREFIX, "");
  return slugify(host);
}

/**
 * The candidate after this record: new facts fill what was unknown, the
 * first name and website seen are kept, and the source is added once.
 */
function mergeCandidate(input: MergeCandidateInput): UniversityCandidate {
  const { existing, facts, id, now, sourceId } = input;
  const sourceIds = new Set(existing?.sourceIds ?? []);
  if (sourceId !== null) sourceIds.add(sourceId);
  return {
    city: existing?.city ?? facts.city,
    countryCode: existing?.countryCode ?? facts.countryCode,
    discoveredAt: existing?.discoveredAt ?? now,
    id,
    lastEnrichedAt: existing?.lastEnrichedAt ?? null,
    name: existing?.name ?? facts.name,
    rorId: existing?.rorId ?? facts.rorId,
    sourceIds: [...sourceIds].sort(),
    websiteUrl: existing?.websiteUrl ?? facts.websiteUrl,
  };
}
