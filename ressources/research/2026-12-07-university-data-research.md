# Fiamo — University & Scholarship Data Research

**Date:** 2026-12-07
**Purpose:** plan the information-gathering phase. We looked at 25 popular universities in 5 countries to see **what information actually exists**, **what we can show students**, and **how to make search and filters personal**.

> ⚠ **These facts are research notes, not seed data.** Several sources disagree (flagged ⚠ below), and many 2026 deadlines have already passed. Every figure must be re-checked on the official page before it is published (brief §7).

---

## 1. Universities sampled

| Country | Universities | Coverage |
|---|---|---|
| 🇨🇦 Canada | U of Toronto, McGill, UBC, Université de Montréal, Université Laval | Good. Toronto has thin detail on how it treats African diplomas. |
| 🇫🇷 France | Université Paris-Saclay, Sorbonne Université, Université Paris Cité, Sciences Po, Université de Bordeaux | Good. Most rules are national (fees, Campus France, Eiffel). |
| 🇩🇪 Germany | TUM, LMU Munich, Heidelberg, RWTH Aachen, Göttingen (EPOS) | Partial. **LMU and RWTH: nothing specific found.** |
| 🇨🇳 China | Tsinghua, Peking, Fudan, Shanghai Jiao Tong (SJTU), Zhejiang | Partial. **Zhejiang: nothing specific found.** |
| 🇺🇸 USA | Harvard, MIT, Yale, Princeton, Stanford | Good on financial aid. Test-score rules conflict between sources. |

---

## 2. What we found, country by country

### 🇨🇦 Canada

| Topic | Finding |
|---|---|
| Entrance | Toronto has a page for each foreign diploma (for example the French Baccalauréat Général, with English required in Terminale). We found no page for the Togolese BAC II, so its equivalence must be checked university by university. |
| Language (French-speaking universities) | **UdeM, since winter 2026:** minimum **B2** in oral *and* written comprehension, on a test taken within 24 months (TEF, TCF, DELF, DALF). Laval and UdeM share the TFLM test. |
| Tuition | Fees are per credit plus an international supplement, so it is hard to show one number. McGill has a **guaranteed tuition** (fixed for the whole degree) for international undergraduates from Fall 2026. UBC caps increases at **≤3% a year for 4 years**. |
| Scholarships | **Pearson (Toronto):** about 37 per year, worldwide, very prestigious. **Mastercard Foundation Scholars:** McGill (graduate only, Sub-Saharan Africa), Toronto (must be under 35 and from a partner university), UBC. **UdeM:** exemption scholarships that remove the international fee supplement; most strong research-master and PhD admits get one. **Laval:** *Bourses Citoyens du monde* (deadline 15 Jan for 2026-27). |
| Data shape | Many scholarships are **automatic on admission**, not applied for separately. That is a field worth storing. |

### 🇫🇷 France

| Topic | Finding |
|---|---|
| Procedure | **Études en France / Campus France is mandatory for Togolese students** before the visa. There are two tracks: *"Je suis candidat"* (you apply through the platform) and *"Je suis accepté"* (you already have an admission). ⚠ Fees are unclear: a third-party site says €60–100, and an outdated 2020 Togo sheet says 35,000 FCFA. |
| Tuition (non-EU) | **Licence €2,895, Master €3,941** (2025-26). ⚠ €2,902 and €3,950 for 2026-27 according to Paris Cité and CNAM. The national rate for other students is €178 and €254. |
| Exemptions | The **2026 reform (décret 2026-385)** caps exemptions at 30% of foreign students in 2026, 25% in 2027, then 20% in 2028. **Paris-Saclay** grants a partial exemption that brings fees down to the national rate (CA-2026-013). Each university has its own policy, so this is a **per-university field**. |
| Scholarships | **Eiffel (government):** Master **€1,200/month**. PhD ⚠ €2,100 or €2,000/month depending on the source. Max age 29. The **university applies on the student's behalf** (the student cannot apply directly). Deadline was about 8 Jan for 2026. Cannot be combined with another French government scholarship. **Émile Boutmy (Sciences Po):** a full or **€9,500** tuition waiver for non-EU students. Based on the *parents'* tax residence. Lost if the student defers. Cannot be combined with Eiffel. |

### 🇩🇪 Germany

| Topic | Finding |
|---|---|
| Entrance | The big question is whether the BAC gives **direct admission or requires a Studienkolleg** (a preparatory year of 2 semesters, ending with the *Feststellungsprüfung* exam). The **DAAD admission database** answers this per country, but only as guidance. The German embassy in Lomé asks for **both BAC I and BAC II**. |
| Language | German **B1** for a Studienkolleg and **C1** for direct entry to a German-taught degree. Many master's degrees are taught in English. |
| Application route | **uni-assist** (a pre-check called VPD) for degree programs at TUM. Studienkolleg applications go directly to the university. |
| Tuition | Most states are free, **except**: Baden-Württemberg (Heidelberg) charges **€1,500/semester** to non-EU students, and **TUM** has charged non-EU students since WS 2024/25. ⚠ TUM fees from WS 2027/28: Bachelor €2,300 or €3,400, Master €4,600 or €6,800. The official page does not say whether this is per semester or per year. |
| Visa money | **Blocked account: €11,904/year (€992/month)** in 2026 ⚠ one source says €11,208. A scholarship can reduce this amount. |
| Scholarships | **DAAD EPOS:** for development-related master's degrees. Requires **2+ years of work experience**. ⚠ About €850/month for a master's (the FAQ excerpt was cut off). Heidelberg and TUM have their own fee waivers. |

### 🇨🇳 China

| Topic | Finding |
|---|---|
| Entrance | Applicants need a **foreign passport** (Tsinghua). Application fee about **800 RMB** (Tsinghua). Usually one undergraduate program per applicant (Peking). A **physical examination form** is required, valid for 6 months. Documents must be in Chinese or English, or come with a notarized translation. |
| Language | **Programs taught in Chinese:** HSK 3 (bachelor), HSK 4 (master/PhD), and some Tsinghua programs ask for HSK 5. **Programs taught in English:** IELTS 6 or TOEFL iBT 90 (SJTU), or a previous degree taught in English. |
| Tuition | ⚠ There is no official central schedule. A third-party source gives Tsinghua at roughly $3,500–5,500/year depending on the field. |
| Scholarships | **CSC (Chinese Government Scholarship):** **Type A** goes through the embassy, **Type B** goes through the university. **Age limits: under 25 (bachelor), under 35 (master), under 40 (PhD).** Stipend **2,500 / 3,000 / 3,500 RMB a month**, and tuition and housing are covered. There are also **Shanghai Government** and university scholarships. SJTU deadlines for 2027: CSC **15 Feb 2027**, Shanghai and SJTU scholarships **31 Mar 2027**. |
| Data shape | **Hard age limits and HSK levels are perfect for eligibility filters.** |

### 🇺🇸 USA

| Topic | Finding |
|---|---|
| Financial aid model | **Need-blind for international students** (Harvard, MIT, Yale, Princeton, plus Dartmouth, Amherst, Bowdoin, Brown and Notre Dame): asking for aid does not hurt your chances, and they **cover 100% of demonstrated need**. **Stanford is need-aware:** asking for aid makes admission harder, and if you **don't ask at application time, you can never ask later** (official page). |
| Free-tuition thresholds | Harvard and MIT: about **family income under $200,000** means free tuition. ⚠ Yale and Princeton figures vary between sources. |
| Entrance | Fluent English is required (TOEFL, IELTS or Duolingo). ⚠ Stanford requires the **SAT/ACT** again from fall 2026 according to one Stanford page, while an older FAQ says it is optional. Financial aid forms: **CSS Profile** or an alternative, plus the school's own international supplement. |
| Data shape | For the USA the key information is **the financial aid policy**, not the scholarship name. Most aid is the university's own need-based aid, not a named scholarship. |

---

## 3. Key insight: information lives at three levels

Data entry and display get much easier once each fact is stored at the right level, instead of repeated on every university.

| Level | Examples | Store once on… |
|---|---|---|
| **Country rules** | Campus France is mandatory, blocked account €11,904, French fee tier, CSC age limits, visa steps, typical living cost | `Country` |
| **University rules** | Fee exemption policy, need-blind or need-aware, application platform, application fee, own scholarships | `University` |
| **Program details** | Language and test score, level, field, duration, tuition, intake, deadline, prerequisites | `Program` |

A student sees all three combined on one page. The admin types each fact **once**.

---

## 4. Catalogue: information we can show

**Priority:** **V1** = collect now. **V2** = add later. **Filter** = should be a structured field, not free text, so it can drive search.

### 4.1 University

| Field | Example | Priority | Filter |
|---|---|---|---|
| Name, country, city, logo, website | Université Laval, Québec | V1 | ✅ country/city |
| Languages of instruction | FR / EN / DE / ZH | V1 | ✅ |
| Type (public/private) | Public | V1 | ✅ |
| World ranking (QS/THE, with source and year) | QS 2026: #… | V2 | ✅ sort |
| Fee exemption policy for international students | "Partial exemption → national rate" (Paris-Saclay) | V1 | ✅ "Exonération possible" |
| Financial aid policy | need-blind / need-aware / merit only / none | V1 (USA mainly) | ✅ |
| Application platform | Campus France, uni-assist, Common App, CSC portal, direct | V1 | ✅ |
| Application fee | 800 RMB / free | V1 | ✅ "Sans frais de candidature" |
| Number / share of international students | — | V2 | — |
| Togolese / African alumni or student association | — | V2 | — |

### 4.2 Program

| Field | Example | Priority | Filter |
|---|---|---|---|
| Name, level, field, duration | MSc Data Science, 24 months | V1 (exists) | ✅ |
| Language of instruction | English | V1 (exists) | ✅ |
| **Language test required + minimum score** | IELTS 6.0 / TOEFL 90 / B2 TCF / HSK 4 / German C1 | V1 | ✅ "Sans test de langue", "Mon niveau suffit" |
| **Diploma required** | BAC II (série C/D) / Licence in related field | V1 | ✅ |
| **Preparatory year required** | Studienkolleg / année préparatoire | V1 | ✅ "Admission directe" |
| Minimum grade / mention | 12/20, "mention Bien" | V1 if published | ✅ |
| Standardized test | SAT / GRE / GMAT / none | V1 | ✅ |
| Work experience required | 2 years (EPOS-type courses) | V1 | ✅ |
| Tuition per year (+ currency) | €3,941 | V1 (exists) | ✅ budget |
| **Application deadline** + intake | 15 Jan → Sept intake | V1 | ✅ |
| Required documents | CV, letter, transcripts, physical exam… | V1 | — |
| Scholarships automatically considered on admission | Boutmy, UdeM exemption | V1 | ✅ |

### 4.3 Scholarship (beyond the current model)

| Field | Example | Priority | Filter |
|---|---|---|---|
| **Coverage, as checkboxes** | tuition ☑ stipend ☑ housing ☑ flight ☐ insurance ☑ | V1 | ✅ "Bourse complète" |
| **Monthly stipend (number + currency)** | 1,200 EUR / 3,000 RMB | V1 | ✅ sort |
| **Age limit** | ≤29 (Eiffel), <25/<35/<40 (CSC) | V1 | ✅ against the student's age |
| **Work experience** | 2 years (EPOS) | V1 | ✅ |
| **Who applies** | student / university nominates / automatic on admission | V1 | ✅ |
| **Application channel** | embassy (CSC Type A) / university (Type B) / funder site | V1 | — |
| Linked universities/programs | Mastercard → McGill, UBC, Toronto | V1 | ✅ |
| Can be combined with other scholarships | Eiffel: not with other French government scholarships | V1 | — |
| Number of awards per year | ~37 (Pearson) | V2 | sort "chances" |
| Conditions that cancel it | lost if the student defers (Boutmy) | V1 (text) | — |
| Recurring cycle | opens each Oct, closes ~Jan | V1 | ✅ "Bientôt ouverte" |

### 4.4 Country (practical guide)

| Field | Example | Priority |
|---|---|---|
| Mandatory pre-procedure | Études en France (FR), uni-assist/VPD (DE) | V1 |
| **Proof of funds for the visa** (number) | €11,904/yr (DE) | V1 |
| Estimated living cost per year (number) | — | V1 |
| Visa fee and typical delay | — | V1 |
| Work rights while studying | — | V2 |
| Post-study work options | — | V2 |
| Embassy / Campus France Lomé contact | — | V1 |

### 4.5 Fields that are hard or unreliable (be careful)

- **Exact tuition** in Canada (per credit), China (no central schedule) and Germany/TUM (the unit is unclear). Show a range plus "vérifier".
- **Free-tuition income thresholds** in the USA. They change every year and sources disagree.
- **Acceptance rates.** They are rarely published for international students specifically.
- **Equivalence of the Togolese BAC.** Very few universities publish it. The DAAD database helps for Germany. For the others it is an open question, a good candidate for a Fiamo guide.

---

## 5. Making search interesting and personal (without student accounts)

The brief puts accounts in "later". **A no-login profile stored in the browser (localStorage)** gives about 80% of personalization in V1.

### 5.1 "Mon profil en 30 secondes" (6 questions)

1. Level wanted: Licence / Master / Doctorat
2. Diploma: BAC II (série) / Licence / Master, and **grade average**
3. **Age**
4. Languages and tests: French ✔, English level / IELTS score, other
5. **Yearly budget in FCFA** (or "I need a full scholarship")
6. Field of study

With these 6 answers, every card can show a **personal badge** next to the "Ouvert aux Togolais" badge:

- ✅ **Tu remplis les critères**
- ⚠️ **Il te manque : IELTS 6.0** (or "âge > 29", "2 ans d'expérience")
- ❌ **Hors critères**

This turns the structured fields from §4 into instant eligibility checks. It is the strongest feature we can build.

### 5.2 Filters that go beyond the basics

| Filter | Why it matters to a Togolese student |
|---|---|
| **Budget total/an en FCFA** (tuition + living + visa proof of funds) | Students think in FCFA, and the euro peg makes it exact (1 EUR = 655.957 FCFA) |
| **Enseigné en français** | Many students only speak French |
| **Sans test de langue** / **Mon niveau suffit** | Tests cost money and time |
| **Admission directe (pas d'année prépa)** | Saves a year (Germany) |
| **Bourse complète** / **Exonération des frais** | Funding is the biggest barrier |
| **Need-blind** (USA) | Asking for aid does not hurt your chances |
| **Âge compatible** | CSC and Eiffel age limits rule out many students |
| **Clôture dans 30 jours** / **Ouvre bientôt** | Urgency, plus planning for the next cycle |
| **Sans frais de candidature** | Every application fee hurts |
| **Candidature via Campus France Lomé** | One local procedure covers many universities |

### 5.3 Other ideas that make it personal

- **Pathway view (parcours):** match a university or program with the scholarships that fund it. For example: "Master à Paris-Saclay + bourse Eiffel + exonération Saclay = coût estimé X FCFA/an". This is the "find a really good university" moment.
- **Backwards timeline:** "Je veux partir en septembre 2027" → a dated checklist (IELTS by Oct, Campus France by Dec, Eiffel through the university by Jan, visa by June).
- **Entry points by situation** on the home page: *Je viens d'avoir mon BAC* · *J'ai une Licence* · *Je parle seulement français* · *Je veux une bourse complète*.
- **Compare 2–3 universities** side by side (total cost in FCFA, language, deadline, funding).
- **Sort by "match"** (how many profile criteria are met), then by deadline.
- **"Similar options"** at the bottom of each listing: same country and level, cheaper or with a full scholarship.

---

## 6. Suggested data-model changes (proposal, not done)

The current model stores admission requirements and eligibility as **free text** (`LocalizedText`). That works for display, but **free text cannot drive filters or the eligibility badge**. Suggested additions, to discuss before Phase 1:

- `Program`: `languageRequirements[]` (test, minimum score), `requiredDiploma`, `preparatoryYearRequired`, `minGrade`, `standardizedTests[]`, `workExperienceYears`, `applicationDeadline`, `requiredDocuments[]`.
- `University`: `type`, `feeExemptionPolicy`, `financialAidPolicy`, `applicationPlatform`, `applicationFee`.
- `Scholarship`: `coverage` as flags (tuition, stipend, housing, travel, insurance), `monthlyStipend` + currency, `maxAge`, `workExperienceYears`, `applicantType` (student / nominated / automatic), `universityIds[]`, `stackable`, `recurringCycle`.
- `Country`: `proofOfFundsPerYear`, `estimatedLivingCostPerYear`, `mandatoryProcedure`.

Keep the free-text fields **alongside** the structured ones for nuance and conditions.

---

## 7. Open questions for you

1. Should the no-login profile (§5.1) be in V1, or wait for accounts?
2. Should we change the data model (§6) now, before Phase 1, while it is still cheap?
3. Do we keep these 5 countries for launch, or add the UK, Belgium or Morocco (common for Togolese students)?
4. Who checks the BAC II equivalence per country? This could become a dedicated guide.

---

## Sources

**Canada:** [U of T: French Baccalaureate](https://future.utoronto.ca/?p=3718) · [U of T International Bulletin 2025-26](https://internationalprograms.utoronto.ca/wp-content/uploads/UofT_IUAB_2025-26.pdf) · [McGill tuition 2026-27](https://www.mcgill.ca/student-accounts/node/59) · [UBC fees](https://students.ubc.ca/?p=1386) · [UdeM French requirement FAQ](https://admission.umontreal.ca/exigence-de-francais) · [UdeM: 4 things about the French requirement](https://admission.umontreal.ca/en/focus-udem/article/4-things-to-know-about-the-french-admissions-requirement/) · [UdeM: trained abroad](https://admission.umontreal.ca/vous-etes/futurs-etudiants/formes-a-letranger/) · [Laval: international tuition](https://www.ulaval.ca/etudes/droits-de-scolarite/etudiant-de-linternational) · [Laval: Bourses Citoyens du monde](https://www.ulaval.ca/espace-etudiant/bourses-et-aide-financiere/bourses-detudes/bourses-citoyennes-et-citoyens-du-monde-volets-excellence-et-engagement) · [McGill Mastercard Foundation eligibility](https://www.mcgill.ca/mastercardfdn-scholars/node/1257) · [U of T Mastercard 2026-27](https://internationalexperience.utoronto.ca/wp-content/uploads/Graduate-MCF-Announcement-2026-27-1.pdf) · [UBC Mastercard](https://mastercardfdn.scholars.ubc.ca/)

**France:** [Ministry FAQ: differentiated fees](https://www.enseignementsup-recherche.gouv.fr/fr/faq-droits-d-inscription-differencies-pour-les-etudiants-extra-communautaires-103043) · [Service-public: fees](https://www.service-public.gouv.fr/particuliers/actualites/A18927) · [Paris-Saclay fees](https://www.universite-paris-saclay.fr/admission/droits-dinscription) · [Paris Cité fees](https://u-paris.fr/droits-dinscription/) · [CIDJ: 2026 fee increase](https://www.cidj.com/s-orienter/apres-le-bac/etudiants-etrangers-la-hausse-des-frais-d-inscription-appliquee-des-2026) · [Paris-Saclay Eiffel](https://www.universite-paris-saclay.fr/admission/bourses-et-aides-financieres/bourses-dexcellence-eiffel) · [Campus France Eiffel 2026 rules](https://www.campusfrance.org/system/files/medias/documents/2025-09/REGLEMENTATION_LAUREATS_Eiffel_2026.pdf) · [Bordeaux Eiffel](https://www.u-bordeaux.fr/en/international/come-to-bordeaux/international-students/eiffel-scholarship-programmes) · [Sciences Po Émile Boutmy](https://www.sciencespo.fr/students/en/fees-funding/financial-aid/emile-boutmy-scholarship) · [Campus France Togo: EEF guide](https://www.togo.campusfrance.org/system/files/medias/documents/2025-09/Guide%20EEF%20VF.pdf) · [France-Visas Togo](https://france-visas.gouv.fr/fr/togo)

**Germany:** [TUM non-EU tuition](https://www.tum.de/en/studies/fees/tuition) · [TUM waivers](https://tum.de/en/studies/fees/tuition/scholarships-and-waivers) · [TUM uni-assist VPD](https://www.tum.de/en/studies/application/application-info-portal/uni-assist) · [TUM Studienkolleg](https://www.tum.de/en/studies/application/preparatory-study-at-the-studienkolleg) · [Heidelberg international tuition](https://www.uni-heidelberg.de/en/study/management-of-studies/semester-fees/tuition-fees-for-international-students) · [Heidelberg Studienkolleg](https://isz.uni-heidelberg.de/en/studienkolleg) · [DAAD Studienkollegs](https://www.daad.de/en/studying-in-germany/requirements/studienkollegs/) · [DAAD admission database](https://www.daad.de/en/studying-in-germany/requirements/admission-database/) · [German embassy Lomé: study visa](https://lome.diplo.de/blob/2604862/ac61d2fca8907ba648fde89675a0f9fb/visum-studium-frz-pdf-data.pdf) · [Auswärtiges Amt: blocked account](https://www.auswaertiges-amt.de/en/sperrkonto/388600) · [DAAD EPOS](https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/epos/) · [EPOS FAQ](https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/epos_faq_en.pdf)

**China:** [CSC 2026-27 general requirements](https://www.vub.be/sites/default/files/2025-12/2.General%20Requirements%20of%202026-2027%20Chinese%20Government%20Scholarship%20Application.pdf) · [Tsinghua financial aid](https://yz.tsinghua.edu.cn/en/info/1027/1117.htm) · [Tsinghua undergraduate eligibility](https://international.join-tsinghua.edu.cn/Admission1/Eligibility.htm) · [Tsinghua how to apply](https://yz.tsinghua.edu.cn/en/Admissions/How_to_Apply.htm) · [Peking ISD](https://www.isd.pku.edu.cn/en/detail.php?id=730) · [Fudan application materials](https://iss.fudan.edu.cn/Application/Application_Materials.htm) · [SJTU 2027 graduate guide](https://en.sjtu.edu.cn/study-sjtu/prospective/degree-programs/268) · [Shanghai: CGS bilateral guide](https://english.shanghai.gov.cn/en-FAQs-StudyinShanghai/20260304/d488b4ae5965420cbd486fa5657f9942.html) · [NWAFU CSC Type B](https://gjs.nwafu.edu.cn/en/Scholarships/0af2406dc9e14e90b763d121d9272a44.htm)

**USA:** [Yale: aid for international applicants](https://admissions.yale.edu/financial-aid-international-applicants) · [Stanford: international applicants](https://admission.stanford.edu/apply/international/) · [Dartmouth need-blind](https://home.dartmouth.edu/news/2022/01/dartmouth-adopts-need-blind-international-admissions) · [Study International: need-blind list](https://studyinternational.com/news/need-blind-universities-in-the-us/) · [Inside Higher Ed](https://www.insidehighered.com/node/138781)
