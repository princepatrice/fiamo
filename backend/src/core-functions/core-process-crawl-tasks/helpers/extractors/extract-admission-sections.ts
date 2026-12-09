import type { CheerioAPI } from "cheerio";
import type {
  SourcedList,
  University,
} from "../../../../../../shared/shared-interfaces";
import { extractSectionItems } from "./extract-section-items";
import { readPageLanguage } from "./read-page-language";

/**
 * Headings (English, French, German, Chinese) of the section saying who
 * may apply: entry or admission requirements, eligibility.
 */
const ELIGIBILITY_HEADING =
  /requirements|eligib|who can apply|who should apply|qualifications|admission criteria|conditions d['’]admission|critères d['’]admission|admissibilité|conditions d['’]accès|prérequis|pré-requis|zulassungsvoraussetzungen|voraussetzungen|申请条件|入学要求|招生对象|报名条件/;

/**
 * Headings of the section listing the steps to apply.
 */
const STEPS_HEADING =
  /how to apply|application process|application procedure|application steps|steps to apply|apply in \w+ steps|procédure de candidature|procédure d['’]admission|comment candidater|comment postuler|étapes de candidature|bewerbungsverfahren|so bewerben sie sich|ablauf der bewerbung|申请流程|申请程序|报名流程/;

/**
 * Headings of the section listing the documents to send.
 */
const DOCUMENTS_HEADING =
  /required documents|application documents|supporting documents|documents required|documents you need|what you need to apply|pièces à fournir|pièces justificatives|documents à fournir|dossier de candidature|bewerbungsunterlagen|erforderliche unterlagen|benötigte unterlagen|申请材料|所需材料|报名材料/;

/**
 * Admission facts read from an admissions page's sections.
 */
type AdmissionSections = Pick<
  University,
  "applicationSteps" | "eligibility" | "requiredDocuments"
>;

/**
 * Reads the eligibility, application-steps and required-documents sections
 * of an admissions page (multilingual headings above, see
 * extractSectionItems), each as a SourcedList in the page's language
 * credited to `pageUrl`. A section the page does not have is left out, so
 * merging never erases one found earlier.
 */
export function extractAdmissionSections(
  $: CheerioAPI,
  pageUrl: string,
): AdmissionSections {
  const language = readPageLanguage($);
  const listOf = (heading: RegExp): SourcedList | undefined => {
    const items = extractSectionItems($, heading);
    return items.length > 0
      ? { items, language, sourceUrl: pageUrl }
      : undefined;
  };
  return dropAbsent({
    applicationSteps: listOf(STEPS_HEADING),
    eligibility: listOf(ELIGIBILITY_HEADING),
    requiredDocuments: listOf(DOCUMENTS_HEADING),
  });
}

/**
 * The sections without the absent ones.
 */
function dropAbsent(sections: AdmissionSections): AdmissionSections {
  return Object.fromEntries(
    Object.entries(sections).filter(([, list]) => list !== undefined),
  ) as AdmissionSections;
}
