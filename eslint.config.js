const pluginNoOnlyTests = require("eslint-plugin-no-only-tests");
const globals = require("globals");
const js = require("@eslint/js");
const typescriptEslint = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");
const eslintConfigPrettier = require("eslint-config-prettier");

module.exports = [
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    plugins: {
      "@typescript-eslint": typescriptEslint,
      "no-only-tests": pluginNoOnlyTests,
    },
    languageOptions: {
      parser: tsParser,
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        __KUROMOJI_DICT_URL__: "readonly",
      },
    },
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "error",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-var-requires": "off",
      "@typescript-eslint/no-namespace": "off",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "no-unused-expressions": "off",
      "@typescript-eslint/no-unused-expressions": "error",
      "no-only-tests/no-only-tests": "error",
    },
  },
  {
    files: ["**/*.worker.{ts,tsx,js,jsx}"],
    languageOptions: {
      globals: {
        ...globals.worker,
      },
    },
  },
  {
    files: ["demo/extension/**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      globals: {
        ...globals.webextensions,
      },
    },
  },
  {
    files: ["demo/extension/store/*.mjs"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  eslintConfigPrettier,
];
