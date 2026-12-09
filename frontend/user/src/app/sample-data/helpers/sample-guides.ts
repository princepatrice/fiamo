import type { Guide } from "@shared/shared-interfaces";
import { SAMPLE_CREATED_AT } from "./sample-dates";

/**
 * SAMPLE DATA ONLY. Fields every draft guide shares.
 */
const BASE = {
  createdAt: SAMPLE_CREATED_AT,
  status: "published",
  updatedAt: SAMPLE_CREATED_AT,
} as const;

/**
 * SAMPLE DATA ONLY. Draft how-to guides in Markdown, to be reviewed by the
 * Fiamo team before real publication. They describe steps in general terms
 * and give no fee, delay or address.
 */
export const SAMPLE_GUIDES: Guide[] = [
  {
    ...BASE,
    category: "documents",
    content: {
      en: "## Before you start\n\nCheck the list of required documents on the **official site** of the passport service.\n\n## Steps\n\n1. Gather the documents asked for\n2. Book an appointment\n3. Submit the file and pay the fee\n4. Track the collection of your passport\n\nApply early: a scholarship or visa file always needs a valid passport.",
      fr: "## Avant de commencer\n\nVérifie la liste des pièces demandées sur le **site officiel** du service des passeports.\n\n## Étapes\n\n1. Réunir les pièces demandées\n2. Prendre rendez-vous\n3. Déposer le dossier et payer les frais\n4. Suivre le retrait du passeport\n\nFais-le tôt : un dossier de bourse ou de visa demande toujours un passeport valide.",
    },
    id: "obtenir-son-passeport",
    title: { en: "Getting your passport", fr: "Obtenir son passeport" },
  },
  {
    ...BASE,
    category: "documents",
    content: {
      en: "## Why it is asked\n\nUniversities abroad need to trust your diplomas and transcripts.\n\n## Steps\n\n1. Make certified copies\n2. Use a sworn translator if the language requires it\n3. Get the documents legalised\n4. Scan them to a **readable PDF**",
      fr: "## Pourquoi c'est demandé\n\nLes universités à l'étranger doivent pouvoir se fier à tes diplômes et relevés.\n\n## Étapes\n\n1. Faire des copies certifiées\n2. Faire traduire par un traducteur agréé si la langue l'exige\n3. Faire légaliser les documents\n4. Scanner en **PDF lisible**",
    },
    id: "traduire-et-legaliser-ses-diplomes",
    title: {
      en: "Translating and certifying diplomas",
      fr: "Traduire et légaliser ses diplômes",
    },
  },
  {
    ...BASE,
    category: "language_tests",
    content: {
      en: "## Which test?\n\n- **TCF or DELF** for programmes in French\n- **IELTS or TOEFL** for programmes in English\n- **German certificates** for Germany\n- **HSK** for programmes in Chinese\n\n## Steps\n\n1. Read the programme's requirements\n2. Choose the test and the level\n3. Register at an approved centre\n4. Practise with official papers",
      fr: "## Quel test ?\n\n- **TCF ou DELF** pour les formations en français\n- **IELTS ou TOEFL** pour les formations en anglais\n- **Certificats d'allemand** pour l'Allemagne\n- **HSK** pour les formations en chinois\n\n## Étapes\n\n1. Lire les exigences de la formation\n2. Choisir le test et le niveau\n3. S'inscrire dans un centre agréé\n4. S'entraîner avec des sujets officiels",
    },
    id: "quel-test-de-langue",
    title: {
      en: "TCF, DELF, IELTS, TOEFL: which one?",
      fr: "TCF, DELF, IELTS, TOEFL : lequel passer ?",
    },
  },
  {
    ...BASE,
    category: "application",
    content: {
      en: "## A simple structure\n\n1. Who you are\n2. Why this programme\n3. What you bring\n4. Your plan after graduating\n\n## Mistakes to avoid\n\n- Copying a letter found online\n- Sending the same letter everywhere",
      fr: "## Une structure simple\n\n1. Qui tu es\n2. Pourquoi cette formation\n3. Ce que tu apportes\n4. Ton projet après les études\n\n## Erreurs à éviter\n\n- Copier une lettre trouvée en ligne\n- Envoyer la même lettre partout",
    },
    id: "ecrire-une-lettre-de-motivation",
    title: {
      en: "Writing a motivation letter",
      fr: "Écrire une lettre de motivation",
    },
  },
  {
    ...BASE,
    category: "visa",
    content: {
      en: "## Usual evidence\n\n- Admission letter\n- Proof of funds (or scholarship letter)\n- Housing\n- Health insurance\n\n## Steps\n\n1. Gather the documents\n2. Book an appointment at the consulate or visa centre\n3. Prepare for the interview",
      fr: "## Justificatifs habituels\n\n- Lettre d'admission\n- Preuve de ressources (ou lettre de bourse)\n- Logement\n- Assurance santé\n\n## Étapes\n\n1. Rassembler les documents\n2. Prendre rendez-vous au consulat ou au centre de visa\n3. Préparer l'entretien",
    },
    id: "demander-un-visa-etudiant",
    title: {
      en: "Applying for a student visa",
      fr: "Demander un visa étudiant",
    },
  },
  {
    ...BASE,
    category: "application",
    content: {
      en: "## What it is\n\n**Études en France** is the mandatory platform for Togolese students who want to study in France.\n\n## Steps\n\n1. Create your account\n2. Fill in your background\n3. Choose your programmes\n4. Attend the interview and follow the replies",
      fr: "## C'est quoi ?\n\n**Études en France** est la plateforme obligatoire pour les étudiants togolais qui veulent étudier en France.\n\n## Étapes\n\n1. Créer son compte\n2. Remplir son parcours\n3. Choisir ses formations\n4. Passer l'entretien et suivre les réponses",
    },
    id: "utiliser-etudes-en-france",
    title: { en: "Using Études en France", fr: "Utiliser Études en France" },
  },
];
