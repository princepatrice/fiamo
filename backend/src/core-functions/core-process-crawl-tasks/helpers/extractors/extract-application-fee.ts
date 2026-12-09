import type { MoneyAmount } from "../../../../../../shared/shared-interfaces";
import { findMoneyAmounts } from "./find-money-amounts";
import { keywordWindows } from "./keyword-windows";

/**
 * Explicit statements that applying costs nothing.
 */
const NO_FEE =
  /no application fee|application fee is waived|application is free|pas de frais de (?:dossier|candidature)|candidature gratuite|keine bewerbungsgebühr|免申请费/;

/**
 * Cues that the amount right after them is the application fee.
 */
const FEE_CUES =
  /application fee|frais de dossier|frais de candidature|bewerbungsgebühr|申请费/g;

/**
 * Characters read after each fee cue.
 */
const FEE_WINDOW_LENGTH = 120;

/**
 * Smallest plausible application fee.
 */
const MIN_FEE = 5;

/**
 * Largest plausible application fee.
 */
const MAX_FEE = 1_000;

/**
 * Application fee as University stores it: `fee` null with `known` true
 * means "free".
 */
export interface ApplicationFeeFacts {
  fee: MoneyAmount | null;
  known: boolean;
}

/**
 * Extracts the application fee from lower-cased page text: free when the
 * page says so explicitly, the first plausible amount right after a fee cue
 * otherwise, or null when the page says neither (unknown, never "free").
 */
export function extractApplicationFee(
  lowerText: string,
  countryCode: string | null,
): ApplicationFeeFacts | null {
  if (NO_FEE.test(lowerText)) return { fee: null, known: true };
  const match = keywordWindows(lowerText, FEE_CUES, FEE_WINDOW_LENGTH)
    .flatMap((window) => findMoneyAmounts(window, countryCode))
    .find(({ amount }) => amount >= MIN_FEE && amount <= MAX_FEE);
  if (match === undefined) return null;
  return {
    fee: { amount: match.amount, currency: match.currency },
    known: true,
  };
}
