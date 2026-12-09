import { extractLevels } from "../extractors/extract-levels";
import { extractProgramCatalogue } from "../extractors/extract-program-catalogue";
import { loadPage } from "../extractors/load-page";
import { logInfo } from "../../../../utils/logger";
import { createEmptyOutcome } from "./create-empty-outcome";
import type { ParseInput, ParseOutcome, UniversityFacts } from "./parse-page";

/**
 * Parses a university's programmes page (the `university_programs_page`
 * parser) into its programme catalogue (see extractProgramCatalogue) and
 * the study levels the page names. A page listing fewer than two
 * programmes stores no catalogue, so one found earlier is kept.
 */
export function parseUniversityPrograms(input: ParseInput): ParseOutcome {
  const page = loadPage(input.body);
  const programCatalogue = extractProgramCatalogue(page.$, input.task.url);
  const levels = extractLevels(page.lowerText);
  logInfo(parseUniversityPrograms.name, "programmes page read", {
    language: programCatalogue?.language ?? "none",
    levels: levels.join(","),
    programs: programCatalogue?.programs.length ?? 0,
    url: input.task.url,
  });
  const university: UniversityFacts = {
    ...(levels.length > 0 ? { levels } : {}),
    ...(programCatalogue === null ? {} : { programCatalogue }),
  };
  return { ...createEmptyOutcome(), university };
}
