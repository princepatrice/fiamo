import type { Program } from "@shared/shared-interfaces";
import {
  SAMPLE_CREATED_AT,
  sampleDateInDays,
  sampleTimestampDaysAgo,
} from "./sample-dates";

/**
 * The program fields that differ between fictional programs.
 */
type ProgramDetails = Pick<
  Program,
  | "durationMonths"
  | "fieldOfStudyIds"
  | "language"
  | "level"
  | "name"
  | "tuitionCurrency"
  | "tuitionPerYear"
>;

/**
 * Days from today to the next fictional intake (around September).
 */
const NEXT_INTAKE_IN_DAYS = 270;

/**
 * Days since the fictional last verification of every sample program.
 */
const LAST_VERIFIED_DAYS_AGO = 20;

/**
 * SAMPLE DATA ONLY. Requirements text shared by every sample program.
 */
const SAMPLE_REQUIREMENTS = {
  en: "See the university's admission requirements.",
  fr: "Voir les conditions d'admission de l'université.",
} as const;

/**
 * SAMPLE DATA ONLY. Builds one fictional program with the deterministic id
 * `{universityId}--{slug}` and the fields every sample program shares.
 */
function sampleProgram(
  universityId: string,
  slug: string,
  details: ProgramDetails,
): Program {
  return {
    ...details,
    applicationUrl: `https://example.org/fiamo-exemple/${universityId}/${slug}`,
    createdAt: SAMPLE_CREATED_AT,
    id: `${universityId}--${slug}`,
    intakeDates: [sampleDateInDays(NEXT_INTAKE_IN_DAYS)],
    isSampleData: true,
    lastVerifiedAt: sampleTimestampDaysAgo(LAST_VERIFIED_DAYS_AGO),
    requirements: SAMPLE_REQUIREMENTS,
    status: "published",
    universityId,
    updatedAt: SAMPLE_CREATED_AT,
  };
}

/**
 * SAMPLE DATA ONLY. Fictional programs of the sample universities.
 */
export const SAMPLE_PROGRAMS: Program[] = [
  sampleProgram("exemple-lumiere-du-val", "licence-economie", {
    durationMonths: 36,
    fieldOfStudyIds: ["business-economics"],
    language: "fr",
    level: "bachelor",
    name: { en: "Bachelor in Economics", fr: "Licence Économie" },
    tuitionCurrency: "EUR",
    tuitionPerYear: 2895,
  }),
  sampleProgram("exemple-lumiere-du-val", "master-informatique", {
    durationMonths: 24,
    fieldOfStudyIds: ["engineering-digital"],
    language: "fr",
    level: "master",
    name: { en: "Master in Computer Science", fr: "Master Informatique" },
    tuitionCurrency: "EUR",
    tuitionPerYear: 3941,
  }),
  sampleProgram("exemple-grands-lacs", "bac-genie-civil", {
    durationMonths: 48,
    fieldOfStudyIds: ["engineering-digital"],
    language: "fr",
    level: "bachelor",
    name: {
      en: "Bachelor in Civil Engineering",
      fr: "Baccalauréat en génie civil",
    },
    tuitionCurrency: "CAD",
    tuitionPerYear: 14000,
  }),
  sampleProgram("exemple-grands-lacs", "maitrise-environnement", {
    durationMonths: 24,
    fieldOfStudyIds: ["agriculture-environment"],
    language: "fr",
    level: "master",
    name: { en: "Master in Environment", fr: "Maîtrise en environnement" },
    tuitionCurrency: "CAD",
    tuitionPerYear: 20000,
  }),
  sampleProgram("exemple-nordsee", "msc-renewable-energy", {
    durationMonths: 24,
    fieldOfStudyIds: ["engineering-digital", "sciences"],
    language: "en",
    level: "master",
    name: { en: "M.Sc. Renewable Energy", fr: "M.Sc. Énergies renouvelables" },
    tuitionCurrency: "EUR",
    tuitionPerYear: 700,
  }),
  sampleProgram("exemple-lindenhain", "bsc-agrarwissenschaften", {
    durationMonths: 36,
    fieldOfStudyIds: ["agriculture-environment"],
    language: "de",
    level: "bachelor",
    name: {
      en: "B.Sc. Agricultural Sciences",
      fr: "Licence Sciences agronomiques",
    },
    tuitionCurrency: "EUR",
    tuitionPerYear: 600,
  }),
  sampleProgram("exemple-fleuve-de-jade", "mbbs-medicine", {
    durationMonths: 72,
    fieldOfStudyIds: ["health"],
    language: "en",
    level: "bachelor",
    name: { en: "MBBS Medicine", fr: "Médecine (MBBS)" },
    tuitionCurrency: "CNY",
    tuitionPerYear: 30000,
  }),
  sampleProgram("exemple-fleuve-de-jade", "master-international-business", {
    durationMonths: 24,
    fieldOfStudyIds: ["business-economics"],
    language: "en",
    level: "master",
    name: {
      en: "Master in International Business",
      fr: "Master Commerce international",
    },
    tuitionCurrency: "CNY",
    tuitionPerYear: 25000,
  }),
  sampleProgram("exemple-hudson-ridge", "ba-economics", {
    durationMonths: 48,
    fieldOfStudyIds: ["business-economics"],
    language: "en",
    level: "bachelor",
    name: { en: "BA Economics", fr: "Licence (BA) Économie" },
    tuitionCurrency: "USD",
    tuitionPerYear: 62000,
  }),
  sampleProgram("exemple-prairies", "msc-data-science", {
    durationMonths: 20,
    fieldOfStudyIds: ["engineering-digital"],
    language: "en",
    level: "master",
    name: { en: "M.Sc. Data Science", fr: "M.Sc. Science des données" },
    tuitionCurrency: "CAD",
    tuitionPerYear: 21000,
  }),
];
