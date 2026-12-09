/**
 * Root ESLint entry point. Re-uses the backend config verbatim so shared/ is
 * linted under the same standard (§23.1); run through `npm run lint` in
 * backend/, which owns the ESLint installation.
 */
module.exports = require("./backend/eslint.config.js");
