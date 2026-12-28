import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  resolve: {
    alias: { "@": root.replace(/\/$/, ""), "server-only": `${root}tests/server-only-stub.ts` },
  },
  test: {
    include: ["tests/{unit,integration}/**/*.test.ts"],
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
