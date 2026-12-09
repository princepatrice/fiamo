import type { TuitionRange } from "../../../../../../shared/shared-interfaces";
import { findMoneyAmounts, type MoneyMatch } from "./find-money-amounts";
import { keywordWindows } from "./keyword-windows";

/**
 * Cues that the amounts right after them are tuition fees. "Semester
 * contribution" (Semesterbeitrag) is deliberately absent: it is not tuition.
 */
const TUITION_CUES =
  /tuition|frais de scolarité|droits de scolarité|droits d'inscription|studiengebühren|学费/g;

/**
 * Characters read after each tuition cue.
 */
const TUITION_WINDOW_LENGTH = 250;

/**
 * Characters read after an amount to find its unit ("per semester").
 */
const UNIT_WINDOW_LENGTH = 30;

/**
 * Units that make an amount unusable as a yearly figure (per credit, per
 * hour, per month).
 */
const NON_YEARLY_UNITS = /credit|crédit|hour|heure|stunde|month|mois|monat/;

/**
 * Units meaning the amount is per semester; doubled to a yearly figure.
 */
const SEMESTER_UNITS = /semester|semestre/;

/**
 * Semesters in an academic year.
 */
const SEMESTERS_PER_YEAR = 2;

/**
 * Smallest yearly tuition accepted; smaller amounts are noise (a page
 * number, an application fee).
 */
const MIN_YEARLY_TUITION = 100;

/**
 * Largest yearly tuition accepted; larger amounts are noise (a total for a
 * whole degree, a budget figure).
 */
const MAX_YEARLY_TUITION = 150_000;

/**
 * Extracts a yearly tuition range from lower-cased page text, or null.
 * Only amounts within TUITION_WINDOW_LENGTH characters after a tuition cue
 * count; per-semester amounts are doubled; per-credit, per-hour and
 * per-month amounts are dropped because a yearly figure cannot be derived
 * without guessing. When several currencies appear, the first one found
 * wins and the others are ignored.
 */
export function extractTuitionRange(
  lowerText: string,
  countryCode: string | null,
): TuitionRange | null {
  const amounts = findYearlyTuitionAmounts(lowerText, countryCode);
  const currency = amounts[0]?.currency;
  if (currency === undefined) return null;
  const values = amounts
    .filter((match) => match.currency === currency)
    .map(({ amount }) => amount);
  return { currency, max: Math.max(...values), min: Math.min(...values) };
}

/**
 * Every plausible yearly amount found right after a tuition cue, in text
 * order.
 */
function findYearlyTuitionAmounts(
  lowerText: string,
  countryCode: string | null,
): MoneyMatch[] {
  return keywordWindows(lowerText, TUITION_CUES, TUITION_WINDOW_LENGTH)
    .flatMap((window) =>
      findMoneyAmounts(window, countryCode).flatMap((match) =>
        toYearly(match, window),
      ),
    )
    .filter(
      ({ amount }) =>
        amount >= MIN_YEARLY_TUITION && amount <= MAX_YEARLY_TUITION,
    );
}

/**
 * The amount as a yearly figure, or an empty array when its unit rules
 * that out.
 */
function toYearly(match: MoneyMatch, window: string): MoneyMatch[] {
  const unit = window.slice(match.end, match.end + UNIT_WINDOW_LENGTH);
  if (NON_YEARLY_UNITS.test(unit)) return [];
  if (SEMESTER_UNITS.test(unit)) {
    return [{ ...match, amount: match.amount * SEMESTERS_PER_YEAR }];
  }
  return [match];
}
