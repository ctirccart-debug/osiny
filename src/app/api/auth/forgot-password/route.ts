import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { maskEmail } from "@/lib/mask-email";
import { checkRateLimit } from "@/lib/rate-limit";
import { fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const loginId = String(form.get("loginId") || "").trim();

    if (!loginId) {
      return fail("Invalid request", 400);
    }

    const user = await prisma.user.findUnique({ where: { loginId } });

    if (!user || !user.email) {
      return ok({ sent: true });
    }

    const rateLimitKey = `forgot-password:${user.id}`;
    if (!checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000)) {
      return ok({ sent: true });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailOtp: otp,
        emailOtpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
        emailOtpAttempts: 0,
      },
    });

    await sendMail(
      user.email,
      "Password Reset OTP",
      `Your OTP is: ${otp}\n\nThis OTP expires in 5 minutes.`,
    );

    return ok({
      sent: true,
      maskedEmail: maskEmail(user.email),
      userId: user.id,
    });
  } catch {
    return safeServerError();
  }
}
