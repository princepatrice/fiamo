import type { LanguageRequirement } from "@shared/shared-interfaces";
import type {
  Criterion,
  CriterionKind,
  CriterionText,
  Dictionary,
  SiteLanguage,
} from "../../../app-interfaces";
import { formatFcfa } from "../money/format-fcfa";
import { verdictOf } from "./verdict";

/**
 * Builds the text of one criterion kind. Typed per kind so each formatter
 * sees its own payload.
 */
type Formatter<K extends CriterionKind> = (
  criterion: Extract<Criterion, { kind: K }>,
  dictionary: Dictionary,
  language: SiteLanguage,
) => Pick<CriterionText, "short" | "value">;

/**
 * One formatter per criterion kind; `short` is the wording after
 * "Il te manque :".
 */
const FORMATTERS: { [K in CriterionKind]: Formatter<K> } = {
  age: (c, d) => same(d.maxAgeValue(c.maxAge)),
  average: (c, d) => ({
    short: d.missAverage(c.minimum),
    value: `${c.minimum}/20`,
  }),
  budget: (c, d, l) => budgetText(c, d, l),
  fullFunding: (c, d) => ({
    short: d.missFullFunding,
    value: c.fundingType === "full" ? d.fundingFull : d.fundingPartial,
  }),
  internationalStudents: (_c, d) => same(d.valueInternationalNo),
  language: (c, d) => same(requirementsText(c.requirements, d)),
  level: (c, d) => same(c.levels.map((l) => d.levelLabels[l]).join(", ")),
  preparatoryYear: (_c, d) => ({ short: d.missPrep, value: d.prepValue }),
  togolese: (c, d) => ({
    short: d.missTogolese,
    value: togoleseLabel(c.openToTogolese, d),
  }),
  workExperience: (c, d) => ({
    short: d.missExperience(c.years),
    value: d.yearsValue(c.years),
  }),
};

/**
 * Renders a criterion as label, requirement value and "missing" wording.
 */
export function describeCriterion(
  criterion: Criterion,
  dictionary: Dictionary,
  language: SiteLanguage,
): CriterionText {
  const format = FORMATTERS[criterion.kind] as Formatter<CriterionKind>;
  const text = format(criterion as never, dictionary, language);
  return { label: dictionary.criterionLabels[criterion.kind], ...text };
}

/**
 * The one-line eligibility badge text: "Tu remplis les critères",
 * "Il te manque : IELTS 6.5, 2 ans d'expérience" or "Hors critères".
 */
export function eligibilitySummary(
  criteria: Criterion[],
  dictionary: Dictionary,
  language: SiteLanguage,
): string {
  const verdict = verdictOf(criteria);
  if (verdict !== "miss") {
    return verdict === "ok" ? dictionary.eligibleOk : dictionary.eligibleNo;
  }
  const missing = criteria
    .filter((criterion) => criterion.status === "miss")
    .map(
      (criterion) => describeCriterion(criterion, dictionary, language).short,
    );
  return `${dictionary.eligibleMiss} ${missing.join(", ")}`;
}

/**
 * A language requirement as text ("IELTS 6.5", "Allemand B1").
 */
export function requirementText(
  requirement: LanguageRequirement,
  dictionary: Dictionary,
): string {
  return `${dictionary.testLabels[requirement.kind]} ${requirement.minimum}`;
}

/**
 * Accepted alternatives joined with "ou" / "or".
 */
function requirementsText(
  requirements: LanguageRequirement[],
  dictionary: Dictionary,
): string {
  return requirements
    .map((requirement) => requirementText(requirement, dictionary))
    .join(dictionary.orWord);
}

/**
 * Value and short text that read the same.
 */
function same(text: string): Pick<CriterionText, "short" | "value"> {
  return { short: text, value: text };
}

/**
 * Label of an "open to Togolese" value.
 */
function togoleseLabel(
  value: Extract<Criterion, { kind: "togolese" }>["openToTogolese"],
  dictionary: Dictionary,
): string {
  if (value === "yes") {
    return dictionary.togoleseYes;
  }
  return value === "no" ? dictionary.togoleseNo : dictionary.togoleseCheck;
}

/**
 * Budget criterion text: the cost, and what is missing to afford it.
 */
function budgetText(
  criterion: Extract<Criterion, { kind: "budget" }>,
  dictionary: Dictionary,
  language: SiteLanguage,
): Pick<CriterionText, "short" | "value"> {
  if (criterion.costXof === null) {
    return { short: dictionary.missCostUnknown, value: dictionary.costUnknown };
  }
  const value = `≈ ${formatFcfa(criterion.costXof, language)}`;
  if (criterion.needBlind) {
    return { short: dictionary.missAid, value };
  }
  if (criterion.fullScholarshipOnly) {
    return { short: dictionary.missFullFunding, value };
  }
  const over = formatFcfa(criterion.overBudgetXof, language);
  return { short: dictionary.missOverBudget(over), value };
}
