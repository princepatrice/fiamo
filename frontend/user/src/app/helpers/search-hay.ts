import type {
  Country,
  FieldOfStudy,
  ScholarshipSummary,
  StudyLevel,
  UniversitySummary,
} from "@shared/shared-interfaces";
import { DICTIONARY_EN } from "../i18n/dictionary-en";
import { DICTIONARY_FR } from "../i18n/dictionary-fr";
import { normalizeText } from "../shared/helpers/text/normalize-text";

/**
 * Lookups the search text builders need, built once per catalogue.
 */
interface HayLookups {
  countries: Map<string, Country>;
  fields: Map<string, FieldOfStudy>;
}

/**
 * Normalized search text of a scholarship, in both languages, so a query
 * matches whatever language the student types: names, funder, countries,
 * levels and fields. Built once per catalogue load.
 */
export function scholarshipHay(
  scholarship: ScholarshipSummary,
  lookups: HayLookups,
): string {
  const parts = [
    scholarship.name.fr,
    scholarship.name.en ?? "",
    scholarship.funder,
    ...scholarship.destinationCountryCodes.flatMap((code) =>
      countryNames(code, lookups),
    ),
    ...scholarship.levels.flatMap(levelNames),
    ...scholarship.fieldOfStudyIds.flatMap((id) => fieldNames(id, lookups)),
  ];
  return normalizeText(parts.join(" "));
}

/**
 * Normalized search text of a university: name, city, country, levels and
 * teaching languages, in both languages.
 */
export function universityHay(
  university: UniversitySummary,
  lookups: HayLookups,
): string {
  const parts = [
    university.name,
    university.city,
    ...countryNames(university.countryCode, lookups),
    ...university.levels.flatMap(levelNames),
    ...university.languagesOfInstruction.flatMap((code) => [
      DICTIONARY_FR.languageNames[code] ?? code,
      DICTIONARY_EN.languageNames[code] ?? code,
    ]),
  ];
  return normalizeText(parts.join(" "));
}

/**
 * A country's French and English names, or its code when unknown.
 */
function countryNames(code: string, lookups: HayLookups): string[] {
  const country = lookups.countries.get(code);
  return country ? [country.name.fr, country.name.en ?? ""] : [code];
}

/**
 * A field's French and English names.
 */
function fieldNames(id: string, lookups: HayLookups): string[] {
  const field = lookups.fields.get(id);
  return field ? [field.name.fr, field.name.en ?? ""] : [];
}

/**
 * A level's French and English labels.
 */
function levelNames(level: StudyLevel): string[] {
  return [DICTIONARY_FR.levelLabels[level], DICTIONARY_EN.levelLabels[level]];
}
