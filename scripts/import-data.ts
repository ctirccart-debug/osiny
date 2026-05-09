import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";
import { join } from "path";

const prisma = new PrismaClient();

async function main() {
  const dir = join(__dirname, "..", "prisma", "seed-data");

  const users: any[] = JSON.parse(readFileSync(join(dir, "users.json"), "utf-8"));
  const searchLogs: any[] = JSON.parse(readFileSync(join(dir, "search-logs.json"), "utf-8"));
  const settings: any[] = JSON.parse(readFileSync(join(dir, "settings.json"), "utf-8"));
  const mappingPresets: any[] = JSON.parse(readFileSync(join(dir, "mapping-presets.json"), "utf-8"));

  // Import users
  for (const user of users) {
    await prisma.user.create({ data: user });
  }
  console.log(`Imported ${users.length} users`);

  // Import settings first (no dependencies)
  for (const setting of settings) {
    await prisma.settings.create({ data: setting });
  }
  console.log(`Imported ${settings.length} settings`);

  // Import mapping presets
  for (const preset of mappingPresets) {
    await prisma.mappingPreset.create({ data: preset });
  }
  console.log(`Imported ${mappingPresets.length} mapping presets`);

  // Import search logs last (depends on users)
  for (const log of searchLogs) {
    await prisma.searchLog.create({ data: log });
  }
  console.log(`Imported ${searchLogs.length} search logs`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
