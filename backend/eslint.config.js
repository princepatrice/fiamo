const tseslint = require("typescript-eslint");
const typescriptSortKeys = require("eslint-plugin-typescript-sort-keys");

/**
 * ESLint flat config for the FIAMO backend.
 *
 * Encodes the mechanical half of the coding standard (§23.1) verbatim: a
 * linter configured differently has changed the standard. ESLint is pinned to
 * v8 because eslint-plugin-typescript-sort-keys (§18.2) does not support v9+.
 * The shared/ folder is linted with this config too, from the repo root
 * through the root eslint.config.js (see the `lint` script), because ESLint
 * ignores files outside the folder it runs in and the backend compiles
 * shared/.
 *
 * `src/functions/**` is a stray `firebase init` scaffold with its own
 * package.json and tooling; it is ignored here (and excluded in tsconfig.json)
 * so it cannot break the build until it is deleted.
 */
module.exports = tseslint.config(
  {
    ignores: [
      "lib/**",
      "node_modules/**",
      "eslint.config.js",
      "src/functions/**",
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts", "test/**/*.ts", "shared/**/*.ts"],
    plugins: {
      "typescript-sort-keys": typescriptSortKeys,
    },
    rules: {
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
);
