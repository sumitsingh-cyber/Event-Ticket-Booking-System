import "dotenv/config";
import { execFileSync } from "node:child_process";
const url = new URL(process.env.TEST_DATABASE_URL);
if (!url.pathname.endsWith("_test") || url.search)
  throw Error("Expected dedicated _test database without options");
process.env.DATABASE_URL = url.href;
process.env.JWT_SECRET = "isolated-test-secret-for-api-specifications";
for (const args of [
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  ["--import", "tsx", "--test", "tests/api.test.ts", "tests/deploy.test.ts"],
]) {
  execFileSync(process.execPath, args, { stdio: "inherit" });
}
