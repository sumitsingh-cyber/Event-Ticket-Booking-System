import "dotenv/config";
import { defineConfig } from "@playwright/test";
const url = new URL(process.env.TEST_DATABASE_URL!);
if (!url.pathname.endsWith("_test") || url.search)
  throw Error("Dedicated _test URL required");
const baseURL = "http://127.0.0.1:4196";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  expect: { timeout: 3500 },
  use: {
    baseURL,
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: {
    command: "tsx tests/prepare.ts && npm run seed && npm start",
    url: baseURL + "/api/preview",
    env: {
      DATABASE_URL: url.href,
      PORT: "4196",
      ADMIN_PASSWORD: "browser-admin-only",
      ADMIN_EMAIL: "operator@example.org",
      JWT_SECRET: "browser-specs-only-unique-local-secret",
    },
  },
});

