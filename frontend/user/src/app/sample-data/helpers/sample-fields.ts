import type { FieldOfStudy } from "@shared/shared-interfaces";
import { SAMPLE_CREATED_AT } from "./sample-dates";

/**
 * SAMPLE DATA ONLY. Fields of study used by the fictional listings and the
 * profile wizard, until the backend serves the real list.
 */
export const SAMPLE_FIELDS: FieldOfStudy[] = [
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "engineering-digital",
    name: { en: "Engineering and digital", fr: "Ingénierie et numérique" },
    updatedAt: SAMPLE_CREATED_AT,
  },
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "health",
    name: { en: "Health", fr: "Santé" },
    updatedAt: SAMPLE_CREATED_AT,
  },
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "agriculture-environment",
    name: {
      en: "Agriculture and environment",
      fr: "Agriculture et environnement",
    },
    updatedAt: SAMPLE_CREATED_AT,
  },
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "business-economics",
    name: { en: "Business and economics", fr: "Économie et gestion" },
    updatedAt: SAMPLE_CREATED_AT,
  },
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "sciences",
    name: { en: "Sciences", fr: "Sciences" },
    updatedAt: SAMPLE_CREATED_AT,
  },
  {
    createdAt: SAMPLE_CREATED_AT,
    id: "law-policy",
    name: { en: "Law and policy", fr: "Droit et politiques" },
    updatedAt: SAMPLE_CREATED_AT,
  },
];
