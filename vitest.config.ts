// vitest.config.ts
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

const fullCoverage = { statements: 100, branches: 100, functions: 100, lines: 100 };

export default defineConfig({
  plugins: [tsconfigPaths()], // resolves the @/ alias in tests
  test: {
    environment: "node",
    include: ["__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/lib/api-helpers.ts",
        "src/lib/db-error.ts",
        "src/lib/patch.ts",
        "src/lib/persons/to-api-response.ts",
        "src/lib/parent-child/to-api-response.ts",
        "src/lib/partnerships/to-api-response.ts",
      ],
      // Security-edge files must stay fully covered; a drop breaks the build.
      thresholds: {
        "src/lib/api-helpers.ts": fullCoverage,
        "src/lib/db-error.ts": fullCoverage,
        "src/lib/patch.ts": fullCoverage,
        "src/lib/persons/to-api-response.ts": fullCoverage,
        "src/lib/parent-child/to-api-response.ts": fullCoverage,
        "src/lib/partnerships/to-api-response.ts": fullCoverage,
      },
    },
  },
});
