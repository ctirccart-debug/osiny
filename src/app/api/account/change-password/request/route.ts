import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { enforceRequestSize, fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (enforceRequestSize(request, 2048)) return fail("Request too large", 413);

    const session = await getSession();
    if (!session) return fail("Unauthorized", 401);

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("Unauthorized", 401);
    if (!user.email) return fail("No email on account", 400);

    const form = await request.formData();
    const currentPassword = String(form.get("currentPassword") || "").trim();
    const newPassword = String(form.get("newPassword") || "").trim();
    const confirmPassword = String(form.get("confirmPassword") || "").trim();

    if (newPassword.length < 6 || newPassword.length > 72) {
      return fail("New password must be 6-72 characters", 400);
    }
    if (newPassword !== confirmPassword) {
      return fail("Passwords do not match", 400);
    }

    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      return fail("Current password is incorrect", 400);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailOtp: otp,
        emailOtpExpiresAt: new Date(Date.now() + 2 * 60 * 1000),
        emailOtpAttempts: 0,
        pendingPasswordHash: await hashPassword(newPassword),
      },
    });

    await sendMail(
      user.email,
      "Osiny Password Change Verification",
      `Your Osiny password change OTP is: ${otp}\n\nThis code expires in 2 minutes.\n\nIf you did not request a password change, ignore this email.`,
    );

    return ok({ sent: true });
  } catch {
    return safeServerError();
  }
}
