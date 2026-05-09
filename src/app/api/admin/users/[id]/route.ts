import { hashPassword, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubscriptionType } from "@prisma/client";
import { enforceRequestSize, fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (enforceRequestSize(request, 4096)) return fail("Request too large", 413);
    await requireAdmin();
    const { id } = await params;
    const form = await request.formData();

    const subscriptionType = String(form.get("subscriptionType") || "CREDIT");
    const creditsRemaining = Number(form.get("creditsRemaining") || 0);
    const subscriptionStartsAt = form.get("subscriptionStartsAt") ? new Date(String(form.get("subscriptionStartsAt"))) : null;
    const subscriptionEndsAt = form.get("subscriptionEndsAt") ? new Date(String(form.get("subscriptionEndsAt"))) : null;
    const subscriptionDays = form.get("subscriptionDays") ? Number(form.get("subscriptionDays")) : null;
    const monthlyPlanMonths = form.get("monthlyPlanMonths") ? Number(form.get("monthlyPlanMonths")) : null;

    const email = String(form.get("email") || "").trim().toLowerCase();
    const twoStepEnabled = form.get("twoStepEnabled") === "on";

    const updateData: Record<string, unknown> = {
      subscriptionType: subscriptionType as SubscriptionType,
      creditsRemaining,
      subscriptionStartsAt,
      subscriptionEndsAt,
      subscriptionDays,
      monthlyPlanMonths,
      status: form.get("isDisabled") === "on" ? "DISABLED" : "ACTIVE",
      twoStepEnabled,
    };

    if (email) {
      updateData.email = email;
      updateData.loginId = email;
    }

    if (String(form.get("resetPassword") || "").trim().length >= 6) {
      updateData.passwordHash = await hashPassword(String(form.get("resetPassword")));
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    return ok({ updated: true });
  } catch {
    return safeServerError();
  }
}

export function GET() {
  return fail("Method not allowed", 405);
}
