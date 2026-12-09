import { keywordWindows } from "./keyword-windows";

/**
 * Month names and abbreviations in English, French and German, lower-case,
 * mapped to their month number.
 */
const MONTHS: Readonly<Record<string, number>> = {
  apr: 4,
  april: 4,
  aug: 8,
  august: 8,
  août: 8,
  aout: 8,
  avril: 4,
  dec: 12,
  december: 12,
  decembre: 12,
  dezember: 12,
  décembre: 12,
  feb: 2,
  february: 2,
  februar: 2,
  fevrier: 2,
  février: 2,
  jan: 1,
  januar: 1,
  january: 1,
  janvier: 1,
  juillet: 7,
  juin: 6,
  jul: 7,
  juli: 7,
  july: 7,
  jun: 6,
  june: 6,
  juni: 6,
  mai: 5,
  mar: 3,
  march: 3,
  mars: 3,
  may: 5,
  märz: 3,
  nov: 11,
  november: 11,
  novembre: 11,
  oct: 10,
  october: 10,
  octobre: 10,
  oktober: 10,
  sep: 9,
  sept: 9,
  september: 9,
  septembre: 9,
};

/**
 * Regex alternation of every month name, longest first so "janvier" wins
 * over "jan".
 */
const MONTH_ALTERNATION = Object.keys(MONTHS)
  .sort((left, right) => right.length - left.length)
  .join("|");

/**
 * "15 January 2027", "15th Jan", "1er mars 2027", "15. Januar 2027".
 * Groups: day, month name, optional year.
 */
const DAY_MONTH_DATE = new RegExp(
  `(\\d{1,2})(?:st|nd|rd|th|er|\\.)?\\s+(${MONTH_ALTERNATION})(?![a-zà-ÿ])\\.?(?:,?\\s+(\\d{4}))?`,
  "g",
);

/**
 * "January 15, 2027", "Jan 15". Groups: month name, day, optional year.
 */
const MONTH_DAY_DATE = new RegExp(
  `(?<![a-zà-ÿ])(${MONTH_ALTERNATION})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d])(?:,?\\s+(\\d{4}))?`,
  "g",
);

/**
 * "2027-01-15". Groups: year, month, day.
 */
const ISO_DATE = /(\d{4})-(\d{2})-(\d{2})/g;

/**
 * German numeric "15.01.2027". Groups: day, month, year.
 */
const DOTTED_DATE = /(?<!\d)(\d{1,2})\.(\d{1,2})\.(\d{4})/g;

/**
 * Chinese "2027年1月15日". Groups: year, month, day.
 */
const CHINESE_DATE = /(\d{4})年(\d{1,2})月(\d{1,2})日/g;

/**
 * Cues that the date right after them is an application deadline, in
 * English, French, German and Chinese.
 */
const DEADLINE_CUES =
  /deadline|closing date|apply by|applications? (?:must be )?(?:received|submitted) by|due date|date limite|clôture|au plus tard|bewerbungsschluss|bewerbungsfrist|einsendeschluss|截止/g;

/**
 * Wording that a date recurs every year, which makes a date without a year
 * ("15 July of each year") usable: it resolves to the next occurrence.
 */
const ANNUAL_WORDING =
  /each year|every year|annually|chaque année|tous les ans|jährlich|jedes jahr|每年/;

/**
 * Characters read after each deadline cue.
 */
const CUE_WINDOW_LENGTH = 160;

/**
 * Years before the current year a deadline may fall in; older dates are
 * noise (an archived call, a founding year).
 */
const YEARS_BACK = 1;

/**
 * Years after the current year a deadline may fall in.
 */
const YEARS_AHEAD = 3;

/**
 * Length of the year prefix of a `YYYY-MM-DD` date.
 */
const YEAR_LENGTH = 4;

/**
 * Length of a `YYYY-MM-DD` date, the prefix kept from an ISO timestamp.
 */
const ISO_DATE_LENGTH = 10;

/**
 * What resolving a year needs: whether yearless dates are allowed, and
 * today's date to pick their next occurrence.
 */
interface YearContext {
  allowYearless: boolean;
  today: string;
}

/**
 * The captured parts of a date written with a month name.
 */
interface NamedDateParts {
  context: YearContext;
  day: string | undefined;
  month: string | undefined;
  year: string | undefined;
}

/**
 * Input of extractDeadline. `requireCue` limits the search to the text after
 * a deadline cue (whole pages); false reads all of `text` (a section already
 * known to be about the deadline). `today` is the Lomé date `YYYY-MM-DD`.
 */
export interface DeadlineOptions {
  requireCue: boolean;
  today: string;
}

/**
 * Finds the application deadline in page text, as `YYYY-MM-DD`, or null.
 *
 * Rules (never a guess): only real calendar dates count; a date with no year
 * counts only when the text says it recurs every year, and resolves to its
 * next occurrence; dates more than a year back or three years ahead are
 * ignored. Of the dates found, the earliest on or after `today` wins; when
 * all are past, the latest past one is returned (the listing then expires).
 * Numeric dates with slashes are ignored because day/month order is
 * ambiguous.
 */
export function extractDeadline(
  text: string,
  options: DeadlineOptions,
): string | null {
  const lower = text.toLowerCase();
  const scopes = options.requireCue
    ? keywordWindows(lower, DEADLINE_CUES, CUE_WINDOW_LENGTH)
    : [lower];
  const context: YearContext = {
    allowYearless: ANNUAL_WORDING.test(lower),
    today: options.today,
  };
  const dates = scopes.flatMap((scope) => findDates(scope, context));
  return pickDeadline(dates, options.today);
}

/**
 * Every valid date in `text`, in any supported format.
 */
function findDates(text: string, context: YearContext): string[] {
  const named = [
    ...[...text.matchAll(DAY_MONTH_DATE)].map((m) => [m[1], m[2], m[3]]),
    ...[...text.matchAll(MONTH_DAY_DATE)].map((m) => [m[2], m[1], m[3]]),
  ].map(([day, month, year]) =>
    resolveNamedDate({ context, day, month, year }),
  );
  const numeric = [
    ...[...text.matchAll(ISO_DATE)].map((m) => toIsoDate(m[1], m[2], m[3])),
    ...[...text.matchAll(DOTTED_DATE)].map((m) => toIsoDate(m[3], m[2], m[1])),
    ...[...text.matchAll(CHINESE_DATE)].map((m) => toIsoDate(m[1], m[2], m[3])),
  ];
  return [...named, ...numeric].filter((date): date is string => date !== null);
}

/**
 * Turns a matched day, month name and optional year into `YYYY-MM-DD`.
 * Without a year, uses the next occurrence on or after today, but only when
 * the text states the date is annual.
 */
function resolveNamedDate(parts: NamedDateParts): string | null {
  const month = MONTHS[parts.month ?? ""];
  if (month === undefined || parts.day === undefined) return null;
  if (parts.year !== undefined) {
    return toIsoDate(parts.year, String(month), parts.day);
  }
  if (!parts.context.allowYearless) return null;
  const today = parts.context.today;
  const year = Number(today.slice(0, YEAR_LENGTH));
  const thisYear = toIsoDate(String(year), String(month), parts.day);
  if (thisYear === null || thisYear >= today) return thisYear;
  return toIsoDate(String(year + 1), String(month), parts.day);
}

/**
 * Builds `YYYY-MM-DD` from parts, or null when they are not a real date
 * (31 February, month 13).
 */
function toIsoDate(
  year: string | undefined,
  month: string | undefined,
  day: string | undefined,
): string | null {
  const [y, m, d] = [Number(year), Number(month), Number(day)];
  const date = new Date(Date.UTC(y, m - 1, d));
  const valid =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d;
  return valid ? date.toISOString().slice(0, ISO_DATE_LENGTH) : null;
}

/**
 * Chooses the deadline among candidate dates: earliest upcoming, else
 * latest past, ignoring dates outside the plausible year range.
 */
function pickDeadline(dates: readonly string[], today: string): string | null {
  const year = Number(today.slice(0, YEAR_LENGTH));
  const plausible = [...new Set(dates)]
    .filter((date) => {
      const dateYear = Number(date.slice(0, YEAR_LENGTH));
      return dateYear >= year - YEARS_BACK && dateYear <= year + YEARS_AHEAD;
    })
    .sort();
  const upcoming = plausible.find((date) => date >= today);
  return upcoming ?? plausible.at(-1) ?? null;
}
