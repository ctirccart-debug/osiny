import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();

  let updated = 0;
  let skipped = 0;

  for (const user of users) {
    if (!user.email) {
      console.log(`SKIP ${user.id} (loginId: ${user.loginId}) — no email`);
      skipped++;
      continue;
    }

    const email = user.email.trim().toLowerCase();

    if (user.loginId === email) {
      console.log(`OK ${user.id} — already in sync (${email})`);
      skipped++;
      continue;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { loginId: email },
    });

    console.log(`UPDATED ${user.id} — ${user.loginId} -> ${email}`);
    updated++;
  }

  console.log(`\nDone: ${updated} updated, ${skipped} skipped`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
