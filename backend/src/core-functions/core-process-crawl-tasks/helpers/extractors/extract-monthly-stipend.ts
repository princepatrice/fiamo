import type { MoneyAmount } from "../../../../../../shared/shared-interfaces";
import { findMoneyAmounts, type MoneyMatch } from "./find-money-amounts";

/**
 * Characters read before and after an amount to find a monthly cue.
 */
const CUE_DISTANCE = 30;

/**
 * Words after an amount meaning it is paid monthly.
 */
const MONTHLY_AFTER =
  /per month|a month|\/ ?month|monthly|par mois|mensuel|pro monat|im monat|monatlich|每月|\/月/;

/**
 * Words before an amount meaning it is paid monthly ("monthly grant of 992
 * EUR", "allocation mensuelle de 1 200 €").
 */
const MONTHLY_BEFORE = /monthly|mensuel|monatlich|每月/;

/**
 * Smallest plausible monthly stipend.
 */
const MIN_MONTHLY_STIPEND = 100;

/**
 * Largest plausible monthly stipend.
 */
const MAX_MONTHLY_STIPEND = 10_000;

/**
 * Finds the first amount in lower-cased text that is explicitly monthly
 * (a monthly cue within CUE_DISTANCE characters before or after it), or
 * null. Amounts with no monthly wording are never taken for a stipend.
 */
export function extractMonthlyStipend(
  lowerText: string,
  countryCode: string | null,
): MoneyAmount | null {
  const match = findMoneyAmounts(lowerText, countryCode).find(
    (candidate) =>
      candidate.amount >= MIN_MONTHLY_STIPEND &&
      candidate.amount <= MAX_MONTHLY_STIPEND &&
      isMonthly(candidate, lowerText),
  );
  return match === undefined
    ? null
    : { amount: match.amount, currency: match.currency };
}

/**
 * True when a monthly cue sits right before or right after the amount.
 */
function isMonthly(match: MoneyMatch, lowerText: string): boolean {
  const before = lowerText.slice(
    Math.max(0, match.index - CUE_DISTANCE),
    match.index,
  );
  const after = lowerText.slice(match.end, match.end + CUE_DISTANCE);
  return MONTHLY_BEFORE.test(before) || MONTHLY_AFTER.test(after);
}
