import "dotenv/config";
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
const url = new URL(process.env.DATABASE_URL);
if (url.hostname !== "127.0.0.1" || url.pathname !== "/passline")
  throw Error("Use the local example URL");
const pg = new EmbeddedPostgres({
  databaseDir: ".pgdata",
  user: url.username,
  password: url.password,
  port: Number(url.port),
  persistent: true,
  postgresFlags: ["-h", "127.0.0.1"],
});
if (!existsSync(".pgdata/PG_VERSION")) await pg.initialise();
await pg.start();
for (const name of ["passline", "passline_test"]) {
  try {
    await pg.createDatabase(name);
  } catch (e) {
    if (e.code !== "42P04") throw e;
  }
}
console.log("Gatherly PostgreSQL ready");
process.on("SIGINT", async () => {
  await pg.stop();
  process.exit(0);
});
