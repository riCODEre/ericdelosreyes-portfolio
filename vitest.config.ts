import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Vitest config for the portfolio frontend. Same shape as the Viro frontends
// (P0001/viroFE, P0004/virodesignsFE) so specs and habits carry over.
// Unit tests live in test/ and mirror the app/ path they cover.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom", // browser-like DOM for component (Testing Library) tests
    globals: true, // describe/it/expect without imports
    setupFiles: ["./vitest.setup.ts"],
    include: ["test/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["e2e/**", "node_modules/**", ".next/**"],
    css: false,
    // lib/api/config.ts reads this at import time. A fake origin: unit tests
    // stub the transport (axios adapter, fetch) and never reach the real API.
    env: {
      NEXT_PUBLIC_BACKEND_URL: "http://api.unit.test/api/v1",
    },
    // Undo spies, stubbed globals (fetch, matchMedia…) and env between tests.
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text", "json-summary", "html"],
      include: ["app/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}"],
    },
  },
  resolve: {
    // Mirror the "@/*" -> "./*" alias from tsconfig.json.
    alias: { "@": path.resolve(__dirname, "./") },
  },
});
