import type { Criterion, CriterionStatus } from "../../../app-interfaces";

/**
 * Overall verdict of a criterion list: any `no` makes it "Hors critères",
 * otherwise any `miss` makes it "Il te manque…", otherwise all met.
 */
export function verdictOf(criteria: Criterion[]): CriterionStatus {
  if (criteria.some((criterion) => criterion.status === "no")) {
    return "no";
  }
  return criteria.some((criterion) => criterion.status === "miss")
    ? "miss"
    : "ok";
}

/**
 * Number of criteria still to obtain or confirm, used by the match score.
 */
export function countMisses(criteria: Criterion[]): number {
  return criteria.filter((criterion) => criterion.status === "miss").length;
}
