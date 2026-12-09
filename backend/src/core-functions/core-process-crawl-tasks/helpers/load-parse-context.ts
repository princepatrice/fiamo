import type {
  Country,
  CrawlTask,
  University,
  UniversityCandidate,
} from "../../../../../shared/shared-interfaces";
import { COLLECTIONS } from "../../../constants";
import { getDocument } from "../../../utils/firestore-documents";
import { logInfo } from "../../../utils/logger";
import type { ParseContext } from "./parsers/parse-page";

/**
 * Loads the documents a task's parser and appliers need: for a stage-2 task
 * its candidate, its University (null before first creation) and its
 * Country; nothing for a discovery source page. Loaded right before the
 * task is parsed so it reflects writes by earlier tasks of the same run.
 * Firestore errors propagate.
 */
export async function loadParseContext(task: CrawlTask): Promise<ParseContext> {
  const universityId = task.universityId;
  if (universityId === null) {
    return { candidate: null, country: null, university: null };
  }
  const [candidate, university] = await Promise.all([
    loadCandidate(universityId),
    getDocument<University>(COLLECTIONS.universities, universityId),
  ]);
  const country = await loadCountry(
    university?.countryCode ?? candidate?.countryCode,
  );
  logInfo(loadParseContext.name, "parse context loaded", {
    hasCandidate: candidate !== null,
    hasCountry: country !== null,
    hasUniversity: university !== null,
    taskId: task.id,
  });
  return { candidate, country, university };
}

/**
 * The university candidate with this ID, or null when none was discovered.
 */
async function loadCandidate(
  universityId: string,
): Promise<UniversityCandidate | null> {
  return getDocument<UniversityCandidate>(
    COLLECTIONS.universityCandidates,
    universityId,
  );
}

/**
 * The Country for a code, or null when the code is unknown.
 */
async function loadCountry(code: string | undefined): Promise<Country | null> {
  if (code === undefined) return null;
  return getDocument<Country>(COLLECTIONS.countries, code);
}
