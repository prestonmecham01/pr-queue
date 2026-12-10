import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    exclude: ["**/node_modules/**", "e2e/**"],
    coverage: {
      provider: "v8",
      // Measure all app code, plus the pseudonymize script.
      include: ["src/**/*.{ts,tsx}", "scripts/pseudonymize-demo-data.ts"],
      // Only the pseudonymize script must stay at 100%. The rest of src/ is
      // reported but not enforced yet.
      thresholds: {
        "scripts/pseudonymize-demo-data.ts": { 100: true },
      },
    },
  },
});
