import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";
import { join } from "path";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  const searchLogs = await prisma.searchLog.findMany();
  const settings = await prisma.settings.findMany();
  const mappingPresets = await prisma.mappingPreset.findMany();

  const dir = join(__dirname, "..", "prisma", "seed-data");
  writeFileSync(join(dir, "users.json"), JSON.stringify(users, null, 2));
  writeFileSync(join(dir, "search-logs.json"), JSON.stringify(searchLogs, null, 2));
  writeFileSync(join(dir, "settings.json"), JSON.stringify(settings, null, 2));
  writeFileSync(join(dir, "mapping-presets.json"), JSON.stringify(mappingPresets, null, 2));

  console.log(`Exported: ${users.length} users, ${searchLogs.length} search logs, ${settings.length} settings, ${mappingPresets.length} mapping presets`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
