import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { maskEmail } from "@/lib/mask-email";
import { fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("Unauthorized", 401);

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("Unauthorized", 401);

    const form = await request.formData();
    const email = String(form.get("email") || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("Invalid email address", 400);
    }

    const existing = await prisma.user.findFirst({ where: { email } });
    if (existing && existing.id !== user.id) {
      return fail("Email already in use", 400);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: email,
        emailOtp: otp,
        emailOtpExpiresAt: new Date(Date.now() + 2 * 60 * 1000),
        emailOtpAttempts: 0,
      },
    });

    await sendMail(
      email,
      "Osiny Email Verification",
      `Your Osiny email verification OTP is: ${otp}\n\nThis code expires in 2 minutes.\n\nIf you did not request this change, ignore this email.`,
    );

    return ok({
      sent: true,
      maskedEmail: maskEmail(email),
    });
  } catch {
    return safeServerError();
  }
}
