import type { MoneyAmount, TuitionRange } from "@shared/shared-interfaces";
import type { SiteLanguage } from "../../../app-interfaces";

/**
 * Intl locale used for each site language.
 */
const LOCALES: Record<SiteLanguage, string> = { en: "en-GB", fr: "fr-FR" };

/**
 * Formats an amount in its own currency ("1 200 €", "800 CN¥"), with no
 * decimals.
 */
export function formatMoney(
  money: MoneyAmount,
  language: SiteLanguage,
): string {
  return new Intl.NumberFormat(LOCALES[language], {
    currency: money.currency,
    maximumFractionDigits: 0,
    style: "currency",
  }).format(money.amount);
}

/**
 * Formats a tuition range ("2 895 € – 3 941 €"); a single bound is shown
 * alone, and an empty range yields null so the caller can say "à vérifier".
 */
export function formatTuitionRange(
  range: TuitionRange,
  language: SiteLanguage,
): string | null {
  const bounds = [range.min, range.max].filter(
    (value): value is number => value !== undefined,
  );
  const unique = [...new Set(bounds)];
  if (!unique.length) {
    return null;
  }
  return unique
    .map((amount) =>
      formatMoney({ amount, currency: range.currency }, language),
    )
    .join(" – ");
}
