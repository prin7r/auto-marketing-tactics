import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const client = new Client({ connectionString: DATABASE_URL });

async function migrate(): Promise<void> {
  await client.connect();
  console.log("[MIGRATE] Connected to PostgreSQL");

  const migrationsDir = path.join(__dirname, "..", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    console.log(`[MIGRATE] Applying ${file}`);
    await client.query(sql);
    console.log(`[MIGRATE] ${file} — done`);
  }

  await client.end();
  console.log("[MIGRATE] All migrations applied");
}

migrate().catch((err) => {
  console.error("[MIGRATE] Error:", err);
  process.exit(1);
});
