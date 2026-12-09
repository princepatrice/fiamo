import "./helpers/target-environment";
import type {
  Country,
  FieldOfStudy,
  LocalizedText,
} from "../../shared/shared-interfaces";
import {
  COLLECTIONS,
  COUNTRY_CODES,
  type CollectionName,
} from "../src/constants";
import { markCatalogueDirty } from "../src/core-functions/helpers/catalogue-state";
import { getDocuments, setDocuments } from "../src/utils/firestore-documents";
import { logError, logInfo } from "../src/utils/logger";

/**
 * A Country without the fields the seed computes (`id`, timestamps).
 */
type CountrySeed = Omit<Country, "createdAt" | "id" | "updatedAt">;

/**
 * A FieldOfStudy without its timestamps.
 */
type FieldSeed = Omit<FieldOfStudy, "createdAt" | "updatedAt">;

/**
 * Reason recorded on the catalogue dirty marker.
 */
const DIRTY_REASON = "reference data seeded";

/**
 * FCFA per euro: the fixed CFA franc peg, exact.
 */
const XOF_PER_EUR = 655.957;

/**
 * Canada. Rate approximate (about 405 FCFA per CAD, late 2026; refresh by
 * hand). Living cost from IRCC's proof-of-funds amount for one person
 * outside Quebec (CAD 22,895 a year). Sources: canada.ca study permit pages,
 * quebec.ca (CAQ).
 */
const CANADA: CountrySeed = {
  code: COUNTRY_CODES.canada,
  currencyCode: "CAD",
  estimatedLivingCostXofPerYear: 9_272_000,
  flagEmoji: "🇨🇦",
  guide: {
    costOfLiving: {
      en: "Count about CAD 22,895 a year for living costs outside Quebec (IRCC minimum for one person), more in Toronto or Vancouver. Quebec sets its own amount.",
      fr: "Comptez environ 22 895 CAD par an pour vivre hors Québec (minimum exigé par IRCC pour une personne), davantage à Toronto ou Vancouver. Le Québec fixe son propre montant.",
    },
    languageTests: {
      en: "English programs usually ask for IELTS Academic or TOEFL iBT; French programs may ask for TCF or DELF/DALF. Check each university's minimum scores.",
      fr: "Les programmes en anglais demandent souvent l'IELTS Academic ou le TOEFL iBT ; les programmes en français peuvent demander le TCF ou le DELF/DALF. Vérifiez les scores minimums de chaque université.",
    },
    visa: {
      en: "Apply online to IRCC for a study permit with the letter of acceptance, proof of funds and biometrics. Most applicants also need a provincial attestation letter (PAL/TAL); Quebec requires a CAQ first.",
      fr: "Demandez un permis d'études en ligne auprès d'IRCC avec la lettre d'admission, la preuve de fonds et les données biométriques. La plupart des candidats doivent aussi fournir une attestation provinciale (PAL/TAL) ; le Québec exige d'abord un CAQ.",
    },
  },
  mandatoryProcedure: {
    en: "Study permit from IRCC; provincial attestation letter (PAL/TAL) in most cases; Quebec Acceptance Certificate (CAQ) for studies in Quebec.",
    fr: "Permis d'études d'IRCC ; attestation provinciale (PAL/TAL) dans la plupart des cas ; Certificat d'acceptation du Québec (CAQ) pour étudier au Québec.",
  },
  name: { en: "Canada", fr: "Canada" },
  proofOfFunds: {
    en: "First-year tuition plus CAD 22,895 for living costs (one person, outside Quebec), plus travel costs.",
    fr: "Frais de scolarité de la première année plus 22 895 CAD pour les frais de subsistance (une personne, hors Québec), plus les frais de voyage.",
  },
  xofPerCurrencyUnit: 405,
};

/**
 * France. Euro rate exact (CFA peg). Living cost about EUR 9,600 a year
 * (EUR 800 a month outside Paris). Proof of funds EUR 615 a month for the
 * long-stay student visa. Sources: campusfrance.org, france-visas.gouv.fr.
 */
const FRANCE: CountrySeed = {
  code: COUNTRY_CODES.france,
  currencyCode: "EUR",
  estimatedLivingCostXofPerYear: 6_297_000,
  flagEmoji: "🇫🇷",
  guide: {
    costOfLiving: {
      en: "Count about EUR 800 a month outside Paris and EUR 1,100 or more in Paris. Public universities charge non-EU students differentiated fees unless exempted.",
      fr: "Comptez environ 800 EUR par mois hors Paris et 1 100 EUR ou plus à Paris. Les universités publiques appliquent des droits différenciés aux étudiants hors UE, sauf exonération.",
    },
    languageTests: {
      en: "French-taught programs ask for TCF or DELF/DALF (often B2); English-taught programs ask for IELTS or TOEFL.",
      fr: "Les formations en français demandent le TCF ou le DELF/DALF (souvent B2) ; les formations en anglais demandent l'IELTS ou le TOEFL.",
    },
    visa: {
      en: "Togolese students apply through the mandatory Études en France procedure with Campus France Togo, then request the long-stay student visa (VLS-TS) on France-Visas.",
      fr: "Les étudiants togolais passent par la procédure obligatoire Études en France avec Campus France Togo, puis demandent le visa long séjour étudiant (VLS-TS) sur France-Visas.",
    },
  },
  mandatoryProcedure: {
    en: "Études en France procedure with Campus France Togo (mandatory), then the long-stay student visa.",
    fr: "Procédure Études en France avec Campus France Togo (obligatoire), puis visa long séjour étudiant.",
  },
  name: { en: "France", fr: "France" },
  proofOfFunds: {
    en: "At least EUR 615 a month for the length of the stay (bank statement, sponsor's guarantee or scholarship).",
    fr: "Au moins 615 EUR par mois pour la durée du séjour (relevé bancaire, attestation de prise en charge ou bourse).",
  },
  xofPerCurrencyUnit: XOF_PER_EUR,
};

/**
 * Germany. Euro rate exact (CFA peg). Living cost from the blocked-account
 * amount (EUR 11,904 a year, EUR 992 a month). Sources: auswaertiges-amt.de,
 * daad.de, studienkollegs.de.
 */
const GERMANY: CountrySeed = {
  code: COUNTRY_CODES.germany,
  currencyCode: "EUR",
  estimatedLivingCostXofPerYear: 7_808_000,
  flagEmoji: "🇩🇪",
  guide: {
    costOfLiving: {
      en: "Count about EUR 992 a month, the amount the blocked account must cover. Most public universities charge no tuition, only a semester fee.",
      fr: "Comptez environ 992 EUR par mois, le montant que doit couvrir le compte bloqué. La plupart des universités publiques ne facturent pas de frais de scolarité, seulement une cotisation semestrielle.",
    },
    languageTests: {
      en: "German-taught programs ask for TestDaF or DSH; English-taught programs ask for IELTS or TOEFL.",
      fr: "Les formations en allemand demandent le TestDaF ou le DSH ; les formations en anglais demandent l'IELTS ou le TOEFL.",
    },
    visa: {
      en: "Apply for a national student visa at the German embassy in Lomé with the admission letter, the blocked account and health insurance. BAC holders usually attend a Studienkolleg first.",
      fr: "Demandez un visa national étudiant à l'ambassade d'Allemagne à Lomé avec la lettre d'admission, le compte bloqué et l'assurance maladie. Les titulaires du BAC passent généralement d'abord par un Studienkolleg.",
    },
  },
  mandatoryProcedure: {
    en: "Blocked account (EUR 11,904 a year) and national student visa; a Studienkolleg year is usually required for BAC holders before a Bachelor.",
    fr: "Compte bloqué (11 904 EUR par an) et visa national étudiant ; une année de Studienkolleg est généralement exigée des titulaires du BAC avant une licence.",
  },
  name: { en: "Germany", fr: "Allemagne" },
  proofOfFunds: {
    en: "Blocked account of EUR 11,904 for the first year (EUR 992 a month), or a recognized scholarship or sponsor's declaration.",
    fr: "Compte bloqué de 11 904 EUR pour la première année (992 EUR par mois), ou une bourse reconnue ou une déclaration de prise en charge.",
  },
  xofPerCurrencyUnit: XOF_PER_EUR,
};

/**
 * China. Rate approximate (about 78 FCFA per CNY, late 2026; refresh by
 * hand). Living cost about CNY 36,000 a year. Sources: Chinese embassy in
 * Togo visa pages, university admission pages.
 */
const CHINA: CountrySeed = {
  code: COUNTRY_CODES.china,
  currencyCode: "CNY",
  estimatedLivingCostXofPerYear: 2_808_000,
  flagEmoji: "🇨🇳",
  guide: {
    costOfLiving: {
      en: "Count about CNY 3,000 a month, more in Beijing or Shanghai. Campus housing is often the cheapest option.",
      fr: "Comptez environ 3 000 CNY par mois, davantage à Pékin ou Shanghai. Le logement sur le campus est souvent l'option la moins chère.",
    },
    languageTests: {
      en: "Chinese-taught programs ask for HSK (often level 4 or 5); English-taught programs ask for IELTS or TOEFL or accept a prior degree taught in English.",
      fr: "Les formations en chinois demandent le HSK (souvent niveau 4 ou 5) ; les formations en anglais demandent l'IELTS ou le TOEFL, ou acceptent un diplôme antérieur obtenu en anglais.",
    },
    visa: {
      en: "With the admission letter and the JW201 or JW202 form, apply for an X1 visa (over 180 days) at the Chinese embassy in Lomé, with the foreigner physical examination form.",
      fr: "Avec la lettre d'admission et le formulaire JW201 ou JW202, demandez un visa X1 (plus de 180 jours) à l'ambassade de Chine à Lomé, avec le formulaire d'examen médical pour étrangers.",
    },
  },
  mandatoryProcedure: {
    en: "JW201/JW202 form issued by the university, X1 student visa, then a residence permit within 30 days of arrival.",
    fr: "Formulaire JW201/JW202 délivré par l'université, visa étudiant X1, puis permis de séjour dans les 30 jours suivant l'arrivée.",
  },
  name: { en: "China", fr: "Chine" },
  proofOfFunds: {
    en: "No fixed national amount: the university and embassy may ask for a bank statement or scholarship letter covering tuition and living costs.",
    fr: "Pas de montant national fixe : l'université et l'ambassade peuvent demander un relevé bancaire ou une lettre de bourse couvrant la scolarité et la vie courante.",
  },
  xofPerCurrencyUnit: 78,
};

/**
 * United States. Rate approximate (about 560 FCFA per USD, late 2026;
 * refresh by hand). Living cost about USD 15,000 a year. Sources:
 * travel.state.gov, studyinthestates.dhs.gov.
 */
const UNITED_STATES: CountrySeed = {
  code: COUNTRY_CODES.unitedStates,
  currencyCode: "USD",
  estimatedLivingCostXofPerYear: 8_400_000,
  flagEmoji: "🇺🇸",
  guide: {
    costOfLiving: {
      en: "Count USD 12,000 to 20,000 a year depending on the city; each university publishes its own cost of attendance.",
      fr: "Comptez de 12 000 à 20 000 USD par an selon la ville ; chaque université publie son propre coût total des études.",
    },
    languageTests: {
      en: "Most universities ask for TOEFL iBT, IELTS Academic or Duolingo English Test; many undergraduate programs also consider the SAT or ACT.",
      fr: "La plupart des universités demandent le TOEFL iBT, l'IELTS Academic ou le Duolingo English Test ; beaucoup de programmes de licence regardent aussi le SAT ou l'ACT.",
    },
    visa: {
      en: "With the I-20 from the university, pay the SEVIS fee, complete the DS-160 and attend an F-1 visa interview at the US embassy in Lomé.",
      fr: "Avec le formulaire I-20 de l'université, payez les frais SEVIS, remplissez le DS-160 et passez l'entretien de visa F-1 à l'ambassade des États-Unis à Lomé.",
    },
  },
  mandatoryProcedure: {
    en: "Form I-20 from the university, SEVIS fee, DS-160 and F-1 visa interview.",
    fr: "Formulaire I-20 de l'université, frais SEVIS, DS-160 et entretien de visa F-1.",
  },
  name: { en: "United States", fr: "États-Unis" },
  proofOfFunds: {
    en: "Funds covering at least the first year's cost of attendance shown on the I-20 (tuition and living costs).",
    fr: "Des fonds couvrant au moins le coût de la première année indiqué sur l'I-20 (scolarité et vie courante).",
  },
  xofPerCurrencyUnit: 560,
};

/**
 * The five destination countries of phase 1, in seed order.
 */
const COUNTRIES: readonly CountrySeed[] = [
  CANADA,
  FRANCE,
  GERMANY,
  CHINA,
  UNITED_STATES,
];

/**
 * The fields of study used to tag programs and scholarships, as `[id, fr,
 * en]` rows. IDs are stable slugs: never rename one once in use.
 */
const FIELD_ROWS: readonly (readonly [string, string, string])[] = [
  ["agriculture", "Agriculture et agronomie", "Agriculture and agronomy"],
  [
    "architecture",
    "Architecture et urbanisme",
    "Architecture and urban planning",
  ],
  ["arts-design", "Arts et design", "Arts and design"],
  ["biology", "Biologie", "Biology"],
  ["business-management", "Commerce et gestion", "Business and management"],
  ["chemistry", "Chimie", "Chemistry"],
  [
    "communication-journalism",
    "Communication et journalisme",
    "Communication and journalism",
  ],
  ["computer-science", "Informatique", "Computer science"],
  ["economics", "Économie", "Economics"],
  ["education", "Sciences de l'éducation", "Education"],
  ["engineering", "Ingénierie", "Engineering"],
  [
    "environmental-sciences",
    "Sciences de l'environnement",
    "Environmental sciences",
  ],
  ["finance-accounting", "Finance et comptabilité", "Finance and accounting"],
  ["languages-literature", "Langues et lettres", "Languages and literature"],
  ["law", "Droit", "Law"],
  ["mathematics", "Mathématiques", "Mathematics"],
  ["medicine", "Médecine", "Medicine"],
  ["nursing-health", "Soins infirmiers et santé", "Nursing and health"],
  ["physics", "Physique", "Physics"],
  [
    "political-science",
    "Science politique et relations internationales",
    "Political science and international relations",
  ],
  ["public-health", "Santé publique", "Public health"],
  ["social-sciences", "Sciences sociales", "Social sciences"],
];

/**
 * Manual-run script that writes the reference data (5 countries and the
 * fields of study) to Firestore (the emulator by default, the real project
 * with `--production`: `npm run seed:reference:prod`), then marks the catalogue
 * dirty. Re-running is safe: documents are overwritten under the same IDs
 * and keep their original `createdAt`. Usage, from backend/ with the
 * emulators running: `npm run seed:reference`.
 */
async function seedReferenceData(): Promise<void> {
  const now = new Date().toISOString();
  const countries = COUNTRIES.map((seed) => ({ ...seed, id: seed.code }));
  const fields: FieldSeed[] = FIELD_ROWS.map(([id, fr, en]) => ({
    id,
    name: localized(fr, en),
  }));
  await seedCollection(COLLECTIONS.countries, countries, now);
  await seedCollection(COLLECTIONS.fieldsOfStudy, fields, now);
  await markCatalogueDirty(DIRTY_REASON);
  logInfo(seedReferenceData.name, "reference data seeded", {
    countries: countries.length,
    fieldsOfStudy: fields.length,
  });
}

/**
 * Writes seed documents to one collection with `createdAt` kept from any
 * existing document and `updatedAt` set to `now`. Firestore errors
 * propagate from the helpers.
 */
async function seedCollection<T extends { id: string }>(
  collection: CollectionName,
  seeds: readonly T[],
  now: string,
): Promise<void> {
  const existing = await getDocuments<{ createdAt: string }>(
    collection,
    seeds.map((seed) => seed.id),
  );
  const documents = seeds.map((seed) => ({
    ...seed,
    createdAt: existing.get(seed.id)?.createdAt ?? now,
    updatedAt: now,
  }));
  await setDocuments(collection, documents);
}

/**
 * A LocalizedText from its French and English values.
 */
function localized(fr: string, en: string): LocalizedText {
  return { en, fr };
}

/**
 * Runs the seed and sets a non-zero exit code on failure.
 */
function main(): void {
  seedReferenceData().catch((error: unknown) => {
    logError(main.name, "seeding reference data failed", { error });
    process.exitCode = 1;
  });
}

main();
