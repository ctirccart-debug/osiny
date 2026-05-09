import { ensureBootstrapData } from "@/lib/bootstrap";
import {
  prisma,
  verifyDbConnection,
} from "@/lib/prisma";

import {
  setAuthCookie,
  signToken,
  verifyPassword,
} from "@/lib/auth";

import {
  enforceRequestSize,
  fail,
  ok,
  safeServerError,
} from "@/lib/api-response";

import { loginSchema } from "@/lib/zod-schemas";
import { sendMail } from "@/lib/mail";

export async function POST(
  request: Request,
) {
  try {
    if (
      enforceRequestSize(
        request,
        2048,
      )
    ) {
      return fail(
        "Request too large",
        413,
      );
    }

    await verifyDbConnection();

    await ensureBootstrapData();

    const form =
      await request.formData();

    const parsed =
      loginSchema.safeParse({
        loginId: String(
          form.get("loginId") || "",
        ).trim(),

        password: String(
          form.get("password") || "",
        ).trim(),
      });

    if (!parsed.success) {
      return fail(
        "Invalid credentials",
        401,
      );
    }

    const loginId =
      parsed.data.loginId;
    const normalizedLoginId =
      loginId.trim().toLowerCase();

    const user =
      await prisma.user.findUnique({
        where: {
          loginId: normalizedLoginId,
        },
      });

    const passwordValid = user
      ? await verifyPassword(
          parsed.data.password,
          user.passwordHash,
        )
      : false;

    if (
      !user ||
      !passwordValid ||
      user.status !== "ACTIVE"
    ) {
      return fail(
        "Invalid credentials",
        401,
      );
    }

    const requiresOtp =
      (user.role === "ADMIN" ||
        user.twoStepEnabled) &&
      user.email;

    if (requiresOtp) {
      const otp = Math.floor(
        100000 + Math.random() * 900000
      ).toString();

      await prisma.user.update({
        where: {
          id: user.id,
        },

        data: {
          emailOtp: otp,

          emailOtpExpiresAt:
            new Date(
              Date.now() +
                2 * 60 * 1000
            ),

          emailOtpAttempts: 0,
        },
      });

      if (!user.email) {
        return fail(
          "Email required for OTP",
          400,
        );
      }

      await sendMail(
        user.email,
        "Admin Login OTP",
        `Your OTP is: ${otp}`,
      );

      return ok({
        requiresOtp: true,
        userId: user.id,
      });
    }

    const token =
      await signToken({
        userId: user.id,
        loginId: user.loginId,
        role: user.role,
      });

    await setAuthCookie(token);

    return ok({
      loggedIn: true,
    });
  } catch {
    return safeServerError();
  }
}

export function GET() {
  return fail(
    "Method not allowed",
    405,
  );
}
