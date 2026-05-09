import { readFileSync } from "fs";
import pg from "pg";

const NEON_URL = "postgresql://neondb_owner:npg_axqAFMlm3o8Y@ep-noisy-wave-aqbf5o45.c-8.us-east-1.aws.neon.tech/neondb?sslmode=require";

async function main() {
  // Phase 1: Apply schema
  console.log("=== PHASE 1: Applying schema ===");
  const client = new pg.Client({ connectionString: NEON_URL });
  await client.connect();

  // Drop existing tables and types to start fresh
  const dropTables = [
    `DROP TABLE IF EXISTS "SearchLog" CASCADE`,
    `DROP TABLE IF EXISTS "MappingPreset" CASCADE`,
    `DROP TABLE IF EXISTS "Settings" CASCADE`,
    `DROP TABLE IF EXISTS "User" CASCADE`,
  ];
  for (const stmt of dropTables) {
    try { await client.query(stmt); } catch { /* ignore */ }
  }

  const dropTypes = [
    `DROP TYPE IF EXISTS "SubscriptionType" CASCADE`,
    `DROP TYPE IF EXISTS "Role" CASCADE`,
    `DROP TYPE IF EXISTS "UserStatus" CASCADE`,
    `DROP TYPE IF EXISTS "QueryType" CASCADE`,
  ];
  for (const stmt of dropTypes) {
    try { await client.query(stmt); } catch { /* ignore */ }
  }

  const sql = readFileSync("prisma/migration.sql", "utf-8");
  await client.query(sql);
  console.log("Schema applied successfully");
  await client.end();

  // Phase 2: Import data
  console.log("\n=== PHASE 2: Importing data ===");
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  const seedDir = "prisma/seed-data";
  const users = JSON.parse(readFileSync(`${seedDir}/users.json`, "utf-8"));
  const searchLogs = JSON.parse(readFileSync(`${seedDir}/search-logs.json`, "utf-8"));
  const settings = JSON.parse(readFileSync(`${seedDir}/settings.json`, "utf-8"));
  const mappingPresets = JSON.parse(readFileSync(`${seedDir}/mapping-presets.json`, "utf-8"));

  for (const user of users) {
    await prisma.user.create({ data: user });
  }
  console.log(`Imported ${users.length} users`);

  for (const setting of settings) {
    await prisma.settings.create({ data: setting });
  }
  console.log(`Imported ${settings.length} settings`);

  for (const preset of mappingPresets) {
    await prisma.mappingPreset.create({ data: preset });
  }
  console.log(`Imported ${mappingPresets.length} mapping presets`);

  for (const log of searchLogs) {
    await prisma.searchLog.create({ data: log });
  }
  console.log(`Imported ${searchLogs.length} search logs`);

  console.log("\n=== Migration complete ===");
}

main().catch((e) => {
  console.error("Migration failed:", e);
  process.exit(1);
});
