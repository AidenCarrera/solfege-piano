import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // Lets Testing Library unmount each test's tree, along with its listeners.
    globals: true,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
