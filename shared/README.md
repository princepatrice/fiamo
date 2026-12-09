# shared/

Contracts used by both the frontend and the backend. Every interface used in
two or more files lives in `shared-interfaces.ts` (coding standard §16).

## Conventions for every type in `shared-interfaces.ts`

- **Dates are ISO 8601 strings**, never Firestore Timestamps, so the frontend
  needs no Firebase dependency to read them.
  - Calendar dates (deadlines, intakes, opening dates): `YYYY-MM-DD`.
  - Instants (`createdAt`, `updatedAt`, `lastVerifiedAt`): full ISO timestamp
    in UTC.
- **Every persisted document stores its own Firestore document ID** in `id`.
- **Countries** are ISO 3166-1 alpha-2 codes (`FR`, `CA`, `DE`).
- **Languages** are ISO 639-1 codes (`fr`, `en`, `de`).
- **Money** is a plain number in the unit of its paired currency, an ISO 4217
  code (`EUR`, `CAD`, `XOF`).
- **User-facing text** uses `LocalizedText`: French required, English optional.
- **Sample data**: listings carry `isSampleData`; demo records must set it to
  `true` so they are never mistaken for verified facts.

- **FCFA amounts** used by budget filters are stored as plain numbers in XOF
  in fields ending `Xof…` (`estimatedTuitionXofPerYear`).
- **Scraped listings** carry `dataOrigin: "scraped"` and
  `verification: "unverified"`; they are published only when their key
  fields are present (`DiscoveryPublicationRule`) and the frontend labels
  them "Non vérifié — à confirmer sur le site officiel".
- **Endpoints**: every public endpoint's name and payload types are listed in
  `endpoints.ts`.

## Changing a contract

A change here lands with every consumer updated in the same change. Where that
cannot be atomic, make it additive so both shapes are valid at once. Never
change the meaning of an existing field in place (§16.2, §17).
