import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserThrottle } from "@/services/search.service";
import { fail, ok, safeServerError } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireUser();
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        loginId: true,

        role: true,

        status: true,

        subscriptionType: true,

        creditsRemaining: true,

        subscriptionStartsAt: true,

        subscriptionEndsAt: true,

        subscriptionDays: true,

        monthlyPlanMonths: true,
        email: true,
        twoStepEnabled: true,
      },
    });
    if (!user) return fail("User not found", 404);
    const throttle = await getUserThrottle(session);
    return ok({
      loginId: user.loginId,

      role: user.role,

      status: user.status,

      subscriptionType: user.subscriptionType,

      creditsRemaining: user.creditsRemaining,

      subscriptionStartsAt: user.subscriptionStartsAt,

      subscriptionEndsAt: user.subscriptionEndsAt,

      subscriptionDays: user.subscriptionDays,

      monthlyPlanMonths: user.monthlyPlanMonths,
      email: user.email,
      twoStepEnabled: user.twoStepEnabled,
    });
  } catch {
    return safeServerError();
  }
}

export function POST() {
  return fail("Method not allowed", 405);
}
