import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("Unauthorized", 401);

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("Unauthorized", 401);

    const form = await request.formData();
    const otp = String(form.get("otp") || "").trim();

    if (!user.emailOtp || user.emailOtp !== otp) {
      const attempts = (user.emailOtpAttempts ?? 0) + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { emailOtpAttempts: attempts },
      });
      if (attempts >= 5) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            emailOtp: null,
            emailOtpExpiresAt: null,
            emailOtpAttempts: 0,
            pendingPasswordHash: null,
          },
        });
      }
      return fail("Invalid OTP", 401);
    }

    if (!user.emailOtpExpiresAt || user.emailOtpExpiresAt < new Date()) {
      return fail("OTP expired", 401);
    }

    if (!user.pendingPasswordHash) {
      return fail("No pending password change", 400);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: user.pendingPasswordHash,
        pendingPasswordHash: null,
        emailOtp: null,
        emailOtpExpiresAt: null,
        emailOtpAttempts: 0,
      },
    });

    return ok({ success: true });
  } catch {
    return safeServerError();
  }
}
