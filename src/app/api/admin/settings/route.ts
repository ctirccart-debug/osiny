import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { settingsSchema } from "@/lib/zod-schemas";
import { enforceRequestSize, fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (enforceRequestSize(request, 2048)) return fail("Request too large", 413);
    await requireAdmin();
    const form = await request.formData();
    const parsed = settingsSchema.safeParse({
      defaultThrottle: form.get("defaultThrottle"),
      globalCooldownSeconds: form.get("globalCooldownSeconds"),
      maxSearchesPerMinute: form.get("maxSearchesPerMinute"),
      maxFailedSearchesPerMinute: form.get("maxFailedSearchesPerMinute"),
      maintenanceMode: form.get("maintenanceMode") === "on",
    });
    if (!parsed.success) return fail("Invalid payload", 400);

    const settings = await prisma.settings.findFirst();
    if (!settings) {
      await prisma.settings.create({ data: parsed.data });
    } else {
      await prisma.settings.update({ where: { id: settings.id }, data: parsed.data });
    }
    console.info("[admin] settings_updated", {
      defaultThrottle: parsed.data.defaultThrottle,
      cooldown: parsed.data.globalCooldownSeconds,
      maxPerMinute: parsed.data.maxSearchesPerMinute,
    });
    return ok({ updated: true });
  } catch {
    return safeServerError();
  }
}

export function GET() {
  return fail("Method not allowed", 405);
}
