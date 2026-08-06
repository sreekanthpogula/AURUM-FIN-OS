// Dev convenience only: runs a real Postgres binary without Docker, for
// environments where Docker Desktop isn't installed. Not used in
// production or CI — see docker-compose.yml for the normal local path.
import EmbeddedPostgres from "embedded-postgres";

const pg = new EmbeddedPostgres({
  databaseDir: "./.dev-data/postgres",
  user: "aurumos",
  password: "aurumos",
  port: 5433,
  persistent: true,
});

const command = process.argv[2];

if (command === "stop") {
  await pg.stop();
  process.exit(0);
}

await pg.initialise();
await pg.start();

try {
  await pg.createDatabase("aurumos");
} catch {
  // already exists
}

console.log("Local Postgres ready on port 5433 (db: aurumos, user: aurumos)");

process.on("SIGINT", async () => {
  await pg.stop();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await pg.stop();
  process.exit(0);
});
