import type { LanguageTestKind, StudyLevel } from "@shared/shared-interfaces";
import type {
  Dictionary,
  SiteLanguage,
  TeachingLanguagePreference,
  WizardChoice,
} from "../../../app-interfaces";
import {
  AVERAGE_NOT_SAID,
  BUDGET_FULL_SCHOLARSHIP,
  BUDGET_NO_LIMIT,
} from "../../../constants";
import { budgetLabel } from "../../../shared/helpers/profile/profile-labels";

/**
 * Average bands offered, as [stored value, label]; 0 is "prefer not to say".
 */
const AVERAGE_BANDS: readonly (readonly [number, string])[] = [
  [10, "< 12"],
  [12, "12 – 13"],
  [14, "14 – 15"],
  [16, "16 +"],
];

/**
 * Years of experience offered; the last one reads "3 +".
 */
const EXPERIENCE_YEARS = [0, 1, 2, 3];

/**
 * Yearly budgets offered between "full scholarship" and "no limit", in FCFA.
 */
const BUDGET_STEPS = [1_500_000, 4_000_000, 8_000_000];

/**
 * English levels offered, approximating IELTS bands.
 */
const ENGLISH_BANDS = [0, 4.5, 6, 7];

/**
 * The three study levels, each with "after the BAC / Licence / Master".
 */
export function levelChoices(t: Dictionary): WizardChoice<StudyLevel>[] {
  const levels: StudyLevel[] = ["bachelor", "master", "phd"];
  return levels.map((value) => ({
    hint: t.levelAfter[value],
    label: t.levelLabels[value],
    value,
  }));
}

/**
 * Average bands plus "prefer not to say".
 */
export function averageChoices(t: Dictionary): WizardChoice<number>[] {
  const bands = AVERAGE_BANDS.map(([value, label]) => ({
    hint: "",
    label,
    value,
  }));
  return [
    ...bands,
    { hint: "", label: t.preferNotSay, value: AVERAGE_NOT_SAID },
  ];
}

/**
 * Years of work experience, 0 to "3 +".
 */
export function experienceChoices(): WizardChoice<number>[] {
  const last = EXPERIENCE_YEARS[EXPERIENCE_YEARS.length - 1];
  return EXPERIENCE_YEARS.map((value) => ({
    hint: "",
    label: value === last ? `${value} +` : String(value),
    value,
  }));
}

/**
 * Teaching-language preferences.
 */
export function teachingChoices(
  t: Dictionary,
): WizardChoice<TeachingLanguagePreference>[] {
  return [
    { hint: "", label: t.prefFrench, value: "fr" },
    { hint: "", label: t.prefEnglish, value: "en" },
    { hint: "", label: t.prefEither, value: "any" },
  ];
}

/**
 * English levels, from none to very good.
 */
export function englishChoices(t: Dictionary): WizardChoice<number>[] {
  const labels = [
    t.englishNone,
    t.englishBasic,
    t.englishGood,
    t.englishVeryGood,
  ];
  return ENGLISH_BANDS.map((value, index) => ({
    hint: "",
    label: labels[index],
    value,
  }));
}

/**
 * Certificates the student may already hold.
 */
export function heldChoices(t: Dictionary): WizardChoice<LanguageTestKind>[] {
  return [
    { hint: "", label: t.heldTcf, value: "tcf_delf" },
    { hint: "", label: t.heldGerman, value: "german" },
    { hint: "", label: t.heldHsk, value: "hsk" },
  ];
}

/**
 * Yearly budgets, from "full scholarship required" to "no limit".
 */
export function budgetChoices(
  t: Dictionary,
  language: SiteLanguage,
): WizardChoice<number>[] {
  const steps = BUDGET_STEPS.map((value) =>
    choice(t.budgetPerYear, budgetLabel(value, t, language), value),
  );
  return [
    choice(t.budgetFullHint, t.budgetFull, BUDGET_FULL_SCHOLARSHIP),
    ...steps,
    choice(t.budgetNoLimitHint, t.budgetNoLimit, BUDGET_NO_LIMIT),
  ];
}

/**
 * One wizard choice from its hint, label and value.
 */
function choice<T>(hint: string, label: string, value: T): WizardChoice<T> {
  return { hint, label, value };
}
