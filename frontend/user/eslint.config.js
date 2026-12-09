const eslint = require("@eslint/js");
const { defineConfig } = require("eslint/config");
const { fixupPluginRules } = require("@eslint/compat");
const tseslint = require("typescript-eslint");
const angular = require("angular-eslint");
const typescriptSortKeys = require("eslint-plugin-typescript-sort-keys");

/**
 * ESLint flat config for the FIAMO public site (frontend/user).
 *
 * The `rules` block of the TypeScript section encodes the mechanical half of
 * the coding standard (§23.1) verbatim: a linter configured differently has
 * changed the standard. eslint-plugin-typescript-sort-keys (§18.2) predates
 * ESLint 9, so it is wrapped with @eslint/compat's fixupPluginRules, and
 * package.json overrides its peer ranges. Templates get angular-eslint's
 * recommended and accessibility rules.
 */
module.exports = defineConfig([
  {
    ignores: [".angular/**", "dist/**", "node_modules/**", "eslint.config.js"],
  },
  {
    files: ["**/*.ts"],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    plugins: {
      "typescript-sort-keys": fixupPluginRules(typescriptSortKeys),
    },
    processor: angular.processInlineTemplates,
    rules: {
      "@angular-eslint/component-selector": [
        "error",
        { prefix: "app", style: "kebab-case", type: "element" },
      ],
      "@angular-eslint/directive-selector": [
        "error",
        { prefix: "app", style: "camelCase", type: "attribute" },
      ],
      "@typescript-eslint/explicit-function-return-type": [
        "error",
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "max-lines-per-function": [
        "error",
        { IIFEs: true, max: 20, skipBlankLines: false, skipComments: true },
      ],
      "max-params": ["error", 3],
      "no-console": "error",
      "no-empty": ["error", { allowEmptyCatch: false }],
      "no-inline-comments": "error",
      "spaced-comment": "error",
      "typescript-sort-keys/interface": "error",
    },
  },
  {
    files: ["**/*.html"],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
    ],
  },
]);
