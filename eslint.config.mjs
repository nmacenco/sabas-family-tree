import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
]);

export default eslintConfig;
