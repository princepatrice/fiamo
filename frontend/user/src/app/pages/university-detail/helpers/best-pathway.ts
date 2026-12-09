import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import { isDeadlinePassed } from "../../../shared/helpers/dates/deadline";
import { remainingCostXof } from "../../../shared/helpers/money/university-cost";

/**
 * The scholarship leaving the least to pay at a university, with that
 * yearly remainder in FCFA.
 */
interface BestPathway {
  remainingXof: number;
  scholarship: ScholarshipSummary;
}

/**
 * Among the university's open scholarships not closed to Togolese
 * students, the one leaving the least to pay per year; null when the
 * tuition is unknown or no scholarship applies.
 */
export function bestPathway(
  university: Pick<UniversitySummary, "estimatedTuitionXofPerYear">,
  scholarships: ScholarshipSummary[],
  context: { livingCostXof: number; today: Date },
): BestPathway | null {
  const rows = scholarships
    .filter((scholarship) => isCandidate(scholarship, context.today))
    .map((scholarship) => ({
      remainingXof: remainingCostXof(
        university,
        scholarship,
        context.livingCostXof,
      ),
      scholarship,
    }))
    .filter((row): row is BestPathway => row.remainingXof !== null);
  return rows.sort((a, b) => a.remainingXof - b.remainingXof)[0] ?? null;
}

/**
 * Whether a scholarship can still be used: open and not closed to
 * Togolese students.
 */
function isCandidate(scholarship: ScholarshipSummary, today: Date): boolean {
  return (
    scholarship.openToTogolese !== "no" &&
    !isDeadlinePassed(scholarship.deadline, today)
  );
}
