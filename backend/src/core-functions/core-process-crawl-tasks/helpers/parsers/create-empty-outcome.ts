import type { ParseOutcome } from "./parse-page";

/**
 * A ParseOutcome that found nothing, which every parser spreads and then
 * fills in, so each parser lists only the fields it sets.
 */
export function createEmptyOutcome(): ParseOutcome {
  return {
    advancesCursor: false,
    candidates: [],
    followUps: [],
    nextPageUrl: null,
    scholarships: [],
    university: null,
  };
}
