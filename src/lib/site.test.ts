import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each([
  { value: "https://example.com/", expected: "https://example.com" },
  { value: "example.com", expected: "https://example.com" },
  // What copying .env.example without filling it in produces.
  { value: "", expected: "https://solfege.aidencarrera.com" },
])("reads SITE_URL=$value as $expected", async ({ value, expected }) => {
  vi.stubEnv("SITE_URL", value);
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");

  const { SITE_URL } = await import("./site");

  expect(SITE_URL).toBe(expected);
});
