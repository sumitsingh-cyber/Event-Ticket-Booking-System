import { execFileSync } from "node:child_process";

// Preview builds must never migrate or seed the production database.
if (process.env.VERCEL_ENV === "production" && process.env.DATABASE_URL) {
  const { DATABASE_URL, JWT_SECRET, DATABASE_URL_UNPOOLED } = process.env;
  if (!DATABASE_URL || !JWT_SECRET || JWT_SECRET.length < 32) {
    throw Error(
      "Set production DATABASE_URL and a random JWT_SECRET of at least 32 characters.",
    );
  }
  execFileSync(
    process.execPath,
    ["node_modules/prisma/build/index.js", "migrate", "deploy"],
    {
      env: {
        ...process.env,
        DATABASE_URL: DATABASE_URL_UNPOOLED || DATABASE_URL,
      },
      stdio: "inherit",
    },
  );
  if (process.env.SEED_DEMO === "true") {
    execFileSync(process.execPath, ["--import", "tsx", "prisma/seed.ts"], {
      stdio: "inherit",
    });
  }
}

