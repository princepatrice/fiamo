import type {
  Dictionary,
  ProfileChipLookups,
  SiteLanguage,
  StudentProfile,
  TeachingLanguagePreference,
} from "../../../app-interfaces";
import { BUDGET_FULL_SCHOLARSHIP, BUDGET_NO_LIMIT } from "../../../constants";
import { formatFcfa } from "../money/format-fcfa";
import { pickText } from "../text/pick-text";

/**
 * The profile as short chips ("Master", "Santé", "France", "22 ans",
 * "Français", "≤ 4 M FCFA"), shown on the wizard results and "Pour toi".
 */
export function profileChips(
  profile: StudentProfile,
  dictionary: Dictionary,
  lookups: ProfileChipLookups,
): string[] {
  return [
    dictionary.levelLabels[profile.level],
    ...profile.fieldIds.map(
      (id) => pickText(lookups.fields.get(id)?.name, lookups.language) || id,
    ),
    ...countryNames(profile.countryCodes, dictionary, lookups),
    dictionary.maxAgeValue(profile.age),
    teachingLabel(profile.teachingLanguage, dictionary),
    budgetLabel(profile.budgetXof, dictionary, lookups.language),
  ];
}

/**
 * A budget as text: "Bourse complète indispensable", "Pas de limite" or
 * "≤ 4 M FCFA".
 */
export function budgetLabel(
  budgetXof: number,
  dictionary: Dictionary,
  language: SiteLanguage,
): string {
  if (budgetXof === BUDGET_FULL_SCHOLARSHIP) {
    return dictionary.budgetFull;
  }
  if (budgetXof === BUDGET_NO_LIMIT) {
    return dictionary.budgetNoLimit;
  }
  return dictionary.budgetUpTo(formatFcfa(budgetXof, language));
}

/**
 * A teaching-language preference as text.
 */
function teachingLabel(
  preference: TeachingLanguagePreference,
  dictionary: Dictionary,
): string {
  if (preference === "any") {
    return dictionary.prefEither;
  }
  return preference === "fr" ? dictionary.prefFrench : dictionary.prefEnglish;
}

/**
 * Names of the wished countries, or "N'importe où" when none was picked.
 */
function countryNames(
  codes: string[],
  dictionary: Dictionary,
  lookups: ProfileChipLookups,
): string[] {
  if (!codes.length) {
    return [dictionary.anywhere];
  }
  return codes.map(
    (code) =>
      pickText(lookups.countries.get(code)?.name, lookups.language) || code,
  );
}
