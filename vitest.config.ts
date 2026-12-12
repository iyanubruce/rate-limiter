import path from "node:path";

import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "node",
    mockReset: true,
    restoreMocks: true,
    clearMocks: true,
    passWithNoTests: true,
    setupFiles: ["./src/tests/setup.ts"],
    exclude: [...configDefaults.exclude, "dist/**", "coverage/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.d.ts",
        "src/index.ts",
        "src/entry-traffic.ts",
        "src/server.ts",
        "src/trafficServer.ts",
        "src/scripts/**",
        "src/database/migrations/**",
        "src/tests/**",
        "src/**/__mocks__/**",
        "src/**/*.test.ts",
      ],
    },
  },
});
