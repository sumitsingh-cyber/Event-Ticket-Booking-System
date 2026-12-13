import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
function deployment(target: string, database = "") {
  return spawnSync(process.execPath, ["scripts/deploy-db.mjs"], {
    encoding: "utf8",
    env: {
      ...process.env,
      VERCEL: "1",
      VERCEL_ENV: target,
      DATABASE_URL: database,
      DATABASE_URL_UNPOOLED: "",
      JWT_SECRET: "",
    },
  });
}
test("production cannot silently publish a sample-only catalog", () => {
  const result = deployment("production");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DATABASE_URL/);
});
test("production rejects a missing signing secret before database access", () => {
  const result = deployment("production", "postgresql://localhost/example");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET/);
});
test("non-production builds skip migrations without database credentials", () => {
  assert.equal(deployment("preview").status, 0);
});
