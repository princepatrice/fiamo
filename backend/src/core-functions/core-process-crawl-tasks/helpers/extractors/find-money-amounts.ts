import { COUNTRY_CODES } from "../../../../constants";

/**
 * An amount written with a thousands separator ("2,895", "2 895", "2.895")
 * or plain digits, optionally followed by decimals, which are dropped.
 */
const AMOUNT = "(\\d{1,3}(?:[ ,.\\u00a0\\u202f]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?";

/**
 * Currency written before the amount: "€2,895", "CAD 45,000", "$45,000".
 * Groups: currency token, amount.
 */
const PREFIX_AMOUNT = new RegExp(
  `(us\\$|c\\$|ca\\$|\\$|€|£|¥|eur|usd|cad|rmb|cny)\\s?${AMOUNT}`,
  "g",
);

/**
 * Currency written after the amount: "2 895 €", "992 EUR", "26,000 yuan".
 * Groups: amount, currency token.
 */
const SUFFIX_AMOUNT = new RegExp(
  `${AMOUNT}\\s?(€|euros?|eur|usd|cad|dollars?|rmb|cny|yuan|元)(?![a-z])`,
  "g",
);

/**
 * Separators removed from the integer part before parsing.
 */
const THOUSANDS_SEPARATORS = /[ ,.  ]/g;

/**
 * Currency tokens that name exactly one ISO 4217 currency.
 */
const UNAMBIGUOUS_CURRENCIES: Readonly<Record<string, string>> = {
  ca$: "CAD",
  c$: "CAD",
  us$: "USD",
  cad: "CAD",
  cny: "CNY",
  eur: "EUR",
  euro: "EUR",
  euros: "EUR",
  rmb: "CNY",
  usd: "USD",
  yuan: "CNY",
  "£": "GBP",
  "€": "EUR",
  元: "CNY",
};

/**
 * Dollar tokens, shared by several currencies; resolved from the page's
 * country through DOLLAR_CURRENCY_BY_COUNTRY.
 */
const DOLLAR_TOKENS: readonly string[] = ["$", "dollar", "dollars"];

/**
 * Currency a bare dollar sign means on a Canadian or US page. Other
 * countries are absent: there a dollar sign is ambiguous.
 */
const DOLLAR_CURRENCY_BY_COUNTRY: Readonly<Record<string, string>> = {
  [COUNTRY_CODES.canada]: "CAD",
  [COUNTRY_CODES.unitedStates]: "USD",
};

/**
 * Yen/yuan sign, read as renminbi only on Chinese pages.
 */
const YEN_TOKEN = "¥";

/**
 * ISO 4217 code of the renminbi.
 */
const RENMINBI = "CNY";

/**
 * The parts of a regex match toMatch needs: the captured amount and
 * currency token, and the page's country to resolve ambiguous tokens.
 */
interface MatchParts {
  amount: string | undefined;
  countryCode: string | null;
  token: string | undefined;
}

/**
 * One amount found in text. `index` and `end` are its character span, so
 * callers can read the words around it ("per month", "par semestre").
 */
export interface MoneyMatch {
  amount: number;
  currency: string;
  end: number;
  index: number;
}

/**
 * Finds every amount with a recognizable currency in lower-cased text.
 * "$" and "dollars" count only on Canadian (CAD) or US (USD) pages and "¥"
 * only on Chinese pages (CNY); elsewhere they are ambiguous and skipped.
 * Decimals are dropped. Returned in text order.
 */
export function findMoneyAmounts(
  lowerText: string,
  countryCode: string | null,
): MoneyMatch[] {
  const prefixed = [...lowerText.matchAll(PREFIX_AMOUNT)].map((match) =>
    toMatch(match, { amount: match[2], countryCode, token: match[1] }),
  );
  const suffixed = [...lowerText.matchAll(SUFFIX_AMOUNT)].map((match) =>
    toMatch(match, { amount: match[1], countryCode, token: match[2] }),
  );
  return [...prefixed, ...suffixed]
    .filter((match): match is MoneyMatch => match !== null)
    .sort((left, right) => left.index - right.index);
}

/**
 * Builds a MoneyMatch from a regex match, or null when the currency cannot
 * be resolved.
 */
function toMatch(
  match: RegExpMatchArray,
  parts: MatchParts,
): MoneyMatch | null {
  const currency = resolveCurrency(parts.token ?? "", parts.countryCode);
  if (currency === null || parts.amount === undefined) return null;
  const index = match.index ?? 0;
  return {
    amount: Number(parts.amount.replace(THOUSANDS_SEPARATORS, "")),
    currency,
    end: index + match[0].length,
    index,
  };
}

/**
 * Maps a currency token to ISO 4217, using the country for "$" and "¥".
 */
function resolveCurrency(
  token: string,
  countryCode: string | null,
): string | null {
  const direct = UNAMBIGUOUS_CURRENCIES[token];
  if (direct !== undefined) return direct;
  if (DOLLAR_TOKENS.includes(token)) {
    return DOLLAR_CURRENCY_BY_COUNTRY[countryCode ?? ""] ?? null;
  }
  const isRenminbi = token === YEN_TOKEN && countryCode === COUNTRY_CODES.china;
  return isRenminbi ? RENMINBI : null;
}
