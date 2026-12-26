import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
    // Verification builds (NEXT_DIST_DIR=.next-verify).
    ".next-verify*/**",
    // The public landing page is kept exactly as the owner designed it
    // (restored from 80d38d7); it predates these lint rules, so it is not linted.
    "app/(site)/page.tsx",
    "app/(site)/context.tsx",
    // Generated test output (coverage HTML, Playwright reports and traces).
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
  ]),
]);

export default eslintConfig;
