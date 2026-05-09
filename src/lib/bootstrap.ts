import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import bcrypt from "bcryptjs";

const globalForBootstrap = globalThis as unknown as {
  bootstrapPromise?: Promise<void>;
};

function isBcryptHash(value: string) {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

export async function ensureBootstrapData() {
  if (globalForBootstrap.bootstrapPromise) {
    return globalForBootstrap.bootstrapPromise;
  }

  globalForBootstrap.bootstrapPromise = (async () => {
    try {
      const settings = await prisma.settings.findFirst();
      if (!settings) {
        await prisma.settings.create({
          data: {
            defaultThrottle: 10,
            maintenanceMode: false,
            globalCooldownSeconds: 10,
            maxSearchesPerMinute: 30,
            maxFailedSearchesPerMinute: 10,
          },
        });
      }

      const existingAdmin = await prisma.user.findUnique({ where: { loginId: "admin" } });

      if (!existingAdmin) {
        await prisma.user.create({
          data: {
            loginId: "admin",
            passwordHash: await hashPassword("admin123"),
            role: "ADMIN",
            subscriptionType: "LIFETIME",
            creditsRemaining: 0,
            status: "ACTIVE",
          },
        });
        console.info("[startup] admin created", { loginId: "admin" });
      } else {
        const hashLooksValid = isBcryptHash(existingAdmin.passwordHash);
        const passwordMatches = hashLooksValid
          ? await bcrypt.compare("admin123", existingAdmin.passwordHash)
          : false;

        if (!hashLooksValid || !passwordMatches) {
          await prisma.user.update({
            where: { id: existingAdmin.id },
            data: {
              passwordHash: await hashPassword("admin123"),
              role: "ADMIN",
              status: "ACTIVE",
            },
          });
          console.info("[startup] admin password reset to bootstrap default", { loginId: "admin" });
        } else {
          console.info("[startup] admin already exists", { loginId: "admin" });
        }
      }
    } catch (error) {
      console.error("[startup] bootstrap failed");
      globalForBootstrap.bootstrapPromise = undefined;
      throw error;
    }
  })();

  return globalForBootstrap.bootstrapPromise;
}
