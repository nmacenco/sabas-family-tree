import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettierConfig from "eslint-config-prettier/flat";

// Raw colors bypass the token layer (src/styles/tokens.css, docs/design/ui.md).
// Covers Tailwind color utilities built on raw palette names, white/black, token primitives
// (palette-*), with or without variant prefixes (dark:, hover:, md:...), and hex/rgb literals.
const COLOR_UTILITY_PREFIX =
  "(?:bg|text|border|ring|fill|stroke|outline|from|to|via|shadow|divide|placeholder|decoration|accent|caret)";
const RAW_COLOR_NAME =
  "(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}|white|black|palette-[a-z]+-\\d{2,3})";
const RAW_COLOR_UTILITY = `(?:^|[\\s:])${COLOR_UTILITY_PREFIX}-${RAW_COLOR_NAME}(?:\\/\\d+)?!?(?=\\s|$)`;
const RAW_COLOR_VALUE = "(?:#[0-9a-fA-F]{3,8}\\b|\\brgba?\\()";
const RAW_COLOR_PATTERN = `(?:${RAW_COLOR_UTILITY})|${RAW_COLOR_VALUE}`;
const rawColorMessage =
  "Raw color found. Use a semantic token instead (docs/design/ui.md). Exceptions need eslint-disable with a reason.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated coverage reports (gitignored).
    "coverage/**",
  ]),
  {
    // Code quality baseline for all TS code (docs/architecture/code-quality.md).
    files: ["**/*.{ts,tsx,mts}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description", "ts-ignore": true, "ts-nocheck": true },
      ],
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "no-var": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-nested-ternary": "error",
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // Tests may be longer and log freely; the rest of the baseline still applies.
    files: ["__tests__/**/*.ts"],
    rules: { "max-lines": "off", "no-console": "off" },
  },
  {
    // Scripts are CLI entry points: logging to stdout is their output.
    files: ["scripts/**/*.ts"],
    rules: { "no-console": "off" },
  },
  {
    // Only src/db/** (and authorized scripts) may instantiate postgres().
    // Must come before the UI layering block: flat config replaces (not merges) a rule's options.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/db/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "postgres", message: "Import `db` from @/db/client instead (AGENTS.md)." },
          ],
        },
      ],
    },
  },
  {
    // Layering: UI and client hooks never reach the database or server-only modules.
    files: ["src/components/**/*.{ts,tsx}", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "postgres",
              message:
                "UI never talks to Postgres. Fetch data in a Server Component or route handler.",
            },
            {
              name: "drizzle-orm",
              message: "UI never queries the DB. Move the query to a server module.",
            },
            {
              name: "@/lib/auth",
              message: "Read the session on the server and pass plain data as props.",
            },
          ],
          patterns: [
            {
              group: ["@/db", "@/db/*"],
              message: "UI never imports the DB layer (docs/architecture/code-quality.md).",
            },
          ],
        },
      ],
    },
  },
  {
    // Guardrail: UI code must use semantic tokens, never raw colors.
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    ignores: ["src/app/design/tokens/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: `Literal[value=/${RAW_COLOR_PATTERN}/]`,
          message: rawColorMessage,
        },
        {
          selector: `TemplateElement[value.raw=/${RAW_COLOR_PATTERN}/]`,
          message: rawColorMessage,
        },
      ],
    },
  },
  // Last: turns off stylistic rules that Prettier owns.
  prettierConfig,
]);

export default eslintConfig;
