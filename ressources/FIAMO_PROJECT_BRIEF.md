# Fiamo — Project Brief for Claude Code

> **How to use this file:** Put it at the root of an empty project folder, open Claude Code there, and say:
> *"Read FIAMO_PROJECT_BRIEF.md. Start with Phase 0: propose the setup, then wait for my OK before writing code."*

---

## 1. What Fiamo is

**Fiamo** (from the Ewe *"fia mɔ"* — "show the way") is a website that helps **Togolese students** find opportunities to study abroad. It brings international **universities, programs and scholarships** together in one place, and explains clearly **who can apply and how**.

**One sentence:** Fiamo connects Togolese students with international education opportunities and guides them toward applying successfully.

**Tagline:** *Fiamo — Ton chemin vers les études à l'étranger* / *Your path to studying abroad*

## 2. Who uses it

- **Primary:** Togolese students (end of high school / BAC holders, Licence and Master students) looking for a university or scholarship abroad.
- **Secondary:** parents, teachers and school guidance counsellors helping them.
- **Admin:** the Fiamo team, who add and update listings.

**Key realities to design for:**
- Most users are on **mobile phones**, often on **slow or expensive mobile data** → fast, light pages, mobile-first.
- Togo is **French-speaking** → **French is the default language**, English second.
- Many users are new to the process → plain language, no jargon, step-by-step guidance.

## 3. Version 1 scope (MVP)

### Students can:
1. **Browse universities** — country, city, programs, tuition fees, language of instruction, admission requirements, official website link.
2. **Browse scholarships** — funder, countries, levels, fields, funding (full/partial, what is covered), deadline, eligibility, application steps, official link.
3. **Search and filter** by: study level (Licence/Bachelor, Master, PhD), country, field of study, funding type, language, deadline (upcoming / open now), "open to Togolese students".
4. **See eligibility clearly** — a visible badge: *Ouvert aux étudiants togolais* ✅ / ❌ / *À vérifier*, plus the qualifications required.
5. **Learn how to apply** — required documents checklist, key dates, step-by-step process, official application link.
6. **Read guides** — simple articles: how to get a passport, translate/legalize diplomas, take TOEFL/IELTS/TCF/DELF, write a motivation letter, apply for a student visa, use Campus France / Études en France, etc.
7. **Switch language** FR ⇄ EN.

### Admins can:
- Log in to a protected admin area.
- Create, edit, publish/unpublish universities, programs, scholarships and guides.
- See a **"last verified on"** date for each listing and a list of listings not verified in the last 90 days.
- Mark listings as expired when the deadline passes (automatic flag + manual override).

### Explicitly NOT in V1 (planned for later)
- Student accounts and profiles
- Personalized recommendations
- Application tracking
- AI assistant
- Automated scraping of external websites (see section 7)
- Payments

## 4. Pages

| Page | Purpose |
|---|---|
| `/` Home | Hero with search bar, featured scholarships, closing-soon deadlines, popular countries, link to guides |
| `/bourses` Scholarships | List + filters + search |
| `/bourses/[slug]` | Scholarship detail: summary, eligibility, funding, deadline, documents, steps, official link, last verified date |
| `/universites` Universities | List + filters + search |
| `/universites/[slug]` | University detail with its programs |
| `/pays/[country]` | Everything for one country (e.g. France, Canada, Germany, USA, UK) + country-specific tips (visa, language tests, cost of living) |
| `/guides` and `/guides/[slug]` | How-to articles |
| `/a-propos` | About Fiamo, mission, disclaimer |
| `/contact` | Simple contact form (or WhatsApp link) |
| `/admin/...` | Admin dashboard (protected) |

English versions under `/en/...`.

## 5. Data model (starting point — refine in Phase 0)

- **Country** — name (fr/en), code, flag, short guide (visa, language tests, cost of living).
- **University** — name, country, city, website, description (fr/en), tuition range + currency, languages of instruction, admission requirements, logo, last_verified_at, source_url.
- **Program** — university, name, level, field, language, duration, tuition, requirements, intake dates, link.
- **Scholarship** — name, funder/provider, destination countries, levels, fields, funding type (full/partial), what is covered, amount, deadline, opening date, eligibility text, `open_to_togolese` (yes / no / to_verify), required documents (list), application steps (ordered list), official link, source_url, last_verified_at, status (draft / published / expired).
- **FieldOfStudy** — name (fr/en).
- **Guide** — title, slug, content (fr/en), category.
- **AdminUser** — email, role.

All user-facing text fields need **French and English** versions (French required, English optional at first).

## 6. Suggested tech stack

Propose this in Phase 0 and explain the tradeoffs; I am open to a simpler alternative if you think it fits better.

- **Next.js (App Router) + TypeScript** — server-rendered pages, good SEO, fast on mobile.
- **Tailwind CSS** — styling.
- **PostgreSQL** via **Supabase** (database + admin auth + file storage), with **Prisma** or Drizzle as ORM.
- **next-intl** — French/English.
- **Hosting:** Vercel (free tier to start).
- Keep dependencies minimal; no heavy UI frameworks.

## 7. Data and accuracy rules (important)

- **Never invent facts.** Deadlines, amounts and eligibility affect real students' lives. Seed data must either be clearly marked as **sample/demo data** or come from official sources with the `source_url` filled in.
- Every listing shows **"Dernière vérification : [date]"** and a link to the **official source**.
- Show a site-wide note: *"Vérifiez toujours les informations sur le site officiel avant de postuler."*
- **V1 data entry is manual** through the admin area.
- **Later phase:** helper scripts that check official pages for changes (e.g. deadline updated, page gone) and alert admins, rather than publishing scraped data automatically. Any scraping must respect each site's terms of use and robots.txt.

## 8. Design guidelines

- Mobile-first, works well on a small Android phone on a 3G connection.
- Clean, hopeful, trustworthy look. Suggested palette inspired by Togo (green, yellow, a touch of red) used with restraint, on a white background.
- Large readable text, clear buttons, accessible contrast.
- Deadlines and the "open to Togolese students" badge must be visible at a glance on every card.
- Lightweight images; lazy-load; aim for good Lighthouse scores on mobile.

## 9. Build phases

Work phase by phase. At the end of each phase, show me what was done and how to run it, and wait for my OK before starting the next.

- **Phase 0 — Setup & plan:** confirm the stack, propose the folder structure and the final data model, create `CLAUDE.md` with project conventions, initialize git.
- **Phase 1 — Foundation:** project scaffold, database schema, i18n (FR default / EN), base layout (header, footer, language switch), home page skeleton.
- **Phase 2 — Scholarships:** list, filters, search, detail page, with ~10 clearly-marked sample scholarships.
- **Phase 3 — Universities & programs:** list, filters, detail pages, country pages.
- **Phase 4 — Guides:** guides list and detail pages, 3–5 starter guides (drafts for me to review).
- **Phase 5 — Admin:** login, CRUD for all content, "last verified" tracking, expired flag.
- **Phase 6 — Polish & launch:** SEO (metadata, sitemap), performance pass, accessibility pass, deployment to Vercel, short README on how to run and add content.

## 10. Later ideas (do not build yet)

Student profiles · saved favourites · deadline reminders (email / WhatsApp) · personalized recommendations · application tracker · AI assistant that answers questions from Fiamo's own verified data · automated change-detection on official sources · partnerships with schools in Togo.

## 11. How I want you to work

- Ask me questions when something is unclear instead of guessing.
- Explain your choices simply; I am learning as we go.
- Keep the code simple, readable and commented where it helps.
- Commit after each meaningful step with a clear message.
- Tell me honestly what works, what is not finished, and what you could not test.
