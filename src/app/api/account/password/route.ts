import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/zod-schemas";
import { enforceRequestSize, fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    console.info("[account] password_change_submit_started");
    if (enforceRequestSize(request, 2048)) return fail("Request too large", 413);
    const session = await getSession();
    if (!session) return fail("Unauthorized", 401);
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("Unauthorized", 401);
    const form = await request.formData();
    const parsed = changePasswordSchema.safeParse({
      currentPassword: String(form.get("currentPassword") || "").trim(),
      newPassword: String(form.get("newPassword") || "").trim(),
    });
    if (!parsed.success) return fail("Invalid password format", 400);

    if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      console.warn("[account] password_change_failed", { userId: user.id, reason: "current_password_mismatch" });
      return fail("Current password is incorrect", 400);
    }

    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(parsed.data.newPassword) } });
    console.info("[account] password_change_success", { userId: user.id });
    return ok({ updated: true });
  } catch {
    console.error("[account] password_change_failed", { reason: "unexpected_error" });
    return safeServerError();
  }
}

export function GET() {
  return fail("Method not allowed", 405);
}
