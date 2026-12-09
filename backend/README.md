# FIAMO backend

TypeScript Firebase Cloud Functions (v2), Firestore, and Firebase Auth.
Structure and conventions follow the team coding standard.

## Layout

```
backend/
  src/
    index.ts                 exports only: every deployed function
    endpoints/               handle*  HTTP entry points
    core-functions/          core*    business logic, one folder each
    utils/                   feature-agnostic helpers
      firebase-app.ts        Admin SDK init (ADC, no keys)
      firestore-documents.ts generic getDocument / setDocument / queryDocuments
      validate-incoming-req.ts  shared request validator (CORS, auth, body)
      with-correlation-id.ts    entry-point wrapper (correlation ID, 500 net)
      send-core-result.ts       sends a core result as the HTTP response
      logger.ts              structured logs: [fn] description: key=value
      helpers/               used only inside utils/
    constants.ts             static reference values (COLLECTIONS, HTTP_STATUS)
    app-settings.ts          behavior values (function options)
  test/
    grant-admin-role.ts      manual script: make a user an admin
../shared/shared-interfaces.ts  data model + API contracts (frontend + backend)
../firebase.json, ../firestore.rules, ../firestore.indexes.json
```

## Prerequisites

- Node.js 22 (the deployed runtime).
- Firebase CLI 14 or newer: `npm install -g firebase-tools`. Older CLIs refuse
  the `nodejs22` runtime.
- Java 11+ for the Firestore emulator.

## Run locally

```
cd backend
npm install
npm run serve
```

This builds and starts the Functions, Firestore and Auth emulators against
the offline `demo-fiamo` project (no real Firebase project is touched).
Emulator UI: http://127.0.0.1:4000

Endpoints:

| Function              | Method | Access | URL                                                                |
| --------------------- | ------ | ------ | ------------------------------------------------------------------ |
| handleHealthCheck     | GET    | public | http://127.0.0.1:5001/demo-fiamo/us-central1/handleHealthCheck     |
| handleGetAdminProfile | GET    | admin  | http://127.0.0.1:5001/demo-fiamo/us-central1/handleGetAdminProfile |

Every response is `{ ok: true, data }` or `{ ok: false, error, correlationId }`,
and carries an `X-Correlation-Id` header that matches the request's log lines.

## Make someone an admin (emulator)

1. Create the user in the Emulator UI (Authentication tab).
2. In another terminal, from `backend/`, with the emulators running:

```
set FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
npm run grant-admin -- someone@example.com
```

(PowerShell: `$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"`.)

## Checks

```
npm run build   # TypeScript
npm run lint    # ESLint, backend + shared
npm run format:check
```

## Before the first real deployment

- Create the Firebase project, add it to `../.firebaserc`.
- Add the production frontend domains to `ALLOWED_ORIGINS` in
  `src/utils/helpers/apply-cors-headers.ts`.
