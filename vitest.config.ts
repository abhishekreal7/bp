import { defineConfig } from "vitest/config";
import { resolve } from "node:path";
export default defineConfig({
  resolve: { alias: { "@": resolve("src") } },
  esbuild: { jsx: "automatic" },
  test: { testTimeout: 20000, hookTimeout: 20000, fileParallelism: false },
});
