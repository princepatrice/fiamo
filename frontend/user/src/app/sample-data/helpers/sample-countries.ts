import type { Country } from "@shared/shared-interfaces";
import { SAMPLE_CREATED_AT } from "./sample-dates";

/**
 * SAMPLE DATA ONLY. Destination countries of the fictional catalogue. The
 * rules summarise the 2026-12-07 research notes and the living costs and
 * exchange rates are rough estimates: every figure must be checked on the
 * official sources before real publication.
 */
export const SAMPLE_COUNTRIES: Country[] = [
  {
    code: "CA",
    createdAt: SAMPLE_CREATED_AT,
    currencyCode: "CAD",
    estimatedLivingCostXofPerYear: 7_000_000,
    flagEmoji: "🇨🇦",
    guide: {
      costOfLiving: {
        en: "Montréal and Québec City are cheaper than Toronto or Vancouver. Plan for housing, food, transport and winter clothing.",
        fr: "Montréal et Québec coûtent moins cher que Toronto ou Vancouver. Prévois le logement, la nourriture, le transport et les vêtements d'hiver.",
      },
      languageTests: {
        en: "French-speaking universities often ask for B2 (TCF, TEF, DELF or DALF). English-speaking ones ask for IELTS or TOEFL.",
        fr: "Les universités francophones demandent souvent le niveau B2 (TCF, TEF, DELF ou DALF). Les anglophones demandent l'IELTS ou le TOEFL.",
      },
      visa: {
        en: "A study permit is required. For Québec, first get the CAQ (Québec acceptance certificate).",
        fr: "Un permis d'études est obligatoire. Pour le Québec, il faut d'abord le CAQ (certificat d'acceptation du Québec).",
      },
    },
    id: "CA",
    mandatoryProcedure: {
      en: "Study permit; for Québec, the CAQ comes first.",
      fr: "Permis d'études ; pour le Québec, le CAQ d'abord.",
    },
    name: { en: "Canada", fr: "Canada" },
    proofOfFunds: {
      en: "Proof of funds covering tuition and living costs for the first year.",
      fr: "Preuve de fonds couvrant la scolarité et la vie sur place pour la première année.",
    },
    updatedAt: SAMPLE_CREATED_AT,
    xofPerCurrencyUnit: 440,
  },
  {
    code: "CN",
    createdAt: SAMPLE_CREATED_AT,
    currencyCode: "CNY",
    estimatedLivingCostXofPerYear: 4_000_000,
    flagEmoji: "🇨🇳",
    guide: {
      costOfLiving: {
        en: "Campus housing keeps costs low; big cities such as Shanghai cost more.",
        fr: "Le logement sur le campus limite les dépenses ; les grandes villes comme Shanghai coûtent plus cher.",
      },
      languageTests: {
        en: "Programmes taught in Chinese ask for HSK 3 to 5; programmes taught in English ask for IELTS 6 or a previous degree in English.",
        fr: "Les formations en chinois demandent le HSK 3 à 5 ; celles en anglais demandent l'IELTS 6 ou un diplôme précédent en anglais.",
      },
      visa: {
        en: "Study visa with the admission letter and the physical examination form.",
        fr: "Visa d'études avec la lettre d'admission et le formulaire d'examen médical.",
      },
    },
    id: "CN",
    mandatoryProcedure: {
      en: "Physical examination form (valid 6 months) and a valid passport.",
      fr: "Formulaire d'examen médical (valable 6 mois) et passeport valide.",
    },
    name: { en: "China", fr: "Chine" },
    proofOfFunds: {
      en: "Proof of funds or a scholarship award letter.",
      fr: "Preuve de ressources ou lettre d'attribution de bourse.",
    },
    updatedAt: SAMPLE_CREATED_AT,
    xofPerCurrencyUnit: 85,
  },
  {
    code: "DE",
    createdAt: SAMPLE_CREATED_AT,
    currencyCode: "EUR",
    estimatedLivingCostXofPerYear: 7_800_000,
    flagEmoji: "🇩🇪",
    guide: {
      costOfLiving: {
        en: "Most public universities charge little or no tuition, but living costs are significant.",
        fr: "La plupart des universités publiques sont presque gratuites, mais la vie sur place coûte cher.",
      },
      languageTests: {
        en: "German B1 for a Studienkolleg, C1 for a German-taught degree; many master's degrees are taught in English (IELTS).",
        fr: "Allemand B1 pour un Studienkolleg, C1 pour une formation en allemand ; beaucoup de masters sont en anglais (IELTS).",
      },
      visa: {
        en: "National student visa; the embassy in Lomé asks for both BAC I and BAC II.",
        fr: "Visa national étudiant ; l'ambassade à Lomé demande le BAC I et le BAC II.",
      },
    },
    id: "DE",
    mandatoryProcedure: {
      en: "Diploma check (uni-assist); with the BAC, a preparatory year (Studienkolleg) is often required.",
      fr: "Vérification du diplôme (uni-assist) ; avec le BAC, une année préparatoire (Studienkolleg) est souvent demandée.",
    },
    name: { en: "Germany", fr: "Allemagne" },
    proofOfFunds: {
      en: "Blocked account of about €11,904 per year (≈ 7.8M FCFA), which a scholarship can replace.",
      fr: "Compte bloqué d'environ 11 904 € par an (≈ 7,8 M FCFA), qu'une bourse peut remplacer.",
    },
    updatedAt: SAMPLE_CREATED_AT,
    xofPerCurrencyUnit: 655.957,
  },
  {
    code: "FR",
    createdAt: SAMPLE_CREATED_AT,
    currencyCode: "EUR",
    estimatedLivingCostXofPerYear: 6_000_000,
    flagEmoji: "🇫🇷",
    guide: {
      costOfLiving: {
        en: "Paris costs much more than other cities; student housing (CROUS) is the cheapest option.",
        fr: "Paris coûte bien plus cher que les autres villes ; le logement étudiant (CROUS) est le moins cher.",
      },
      languageTests: {
        en: "Programmes in French usually ask for TCF or DELF B2.",
        fr: "Les formations en français demandent en général le TCF ou le DELF B2.",
      },
      visa: {
        en: "Long-stay student visa: admission, proof of funds, housing.",
        fr: "Visa étudiant long séjour : admission, ressources, logement.",
      },
    },
    id: "FR",
    mandatoryProcedure: {
      en: "The Études en France procedure (Campus France Lomé) is mandatory before the visa.",
      fr: "La procédure Études en France (Campus France Lomé) est obligatoire avant le visa.",
    },
    name: { en: "France", fr: "France" },
    proofOfFunds: {
      en: "Proof of resources of about €615 per month.",
      fr: "Justificatif de ressources d'environ 615 € par mois.",
    },
    updatedAt: SAMPLE_CREATED_AT,
    xofPerCurrencyUnit: 655.957,
  },
  {
    code: "US",
    createdAt: SAMPLE_CREATED_AT,
    currencyCode: "USD",
    estimatedLivingCostXofPerYear: 10_000_000,
    flagEmoji: "🇺🇸",
    guide: {
      costOfLiving: {
        en: "High living costs; need-blind universities include them in the aid they award.",
        fr: "Vie sur place chère ; les universités need-blind l'incluent dans l'aide accordée.",
      },
      languageTests: {
        en: "Fluent English is required (TOEFL, IELTS or Duolingo).",
        fr: "Un anglais courant est exigé (TOEFL, IELTS ou Duolingo).",
      },
      visa: {
        en: "F-1 student visa with the I-20 form sent by the university.",
        fr: "Visa étudiant F-1 avec le formulaire I-20 envoyé par l'université.",
      },
    },
    id: "US",
    mandatoryProcedure: {
      en: "Application (often Common App), then the I-20 form and the student visa.",
      fr: "Candidature (souvent Common App), puis formulaire I-20 et visa étudiant.",
    },
    name: { en: "United States", fr: "États-Unis" },
    proofOfFunds: {
      en: "Proof of funding for the first year, or the university's aid letter.",
      fr: "Preuve de financement pour la première année, ou lettre d'aide de l'université.",
    },
    updatedAt: SAMPLE_CREATED_AT,
    xofPerCurrencyUnit: 600,
  },
];
