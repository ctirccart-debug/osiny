import { hashPassword, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createUserSchema } from "@/lib/zod-schemas";
import { enforceRequestSize, fail, ok, safeServerError } from "@/lib/api-response";
import { Prisma } from "@prisma/client";

export async function POST(request: Request) {
  try {
    if (enforceRequestSize(request, 2048)) return fail("Request too large", 413);
    await requireAdmin();
    const form = await request.formData();
    const parsed = createUserSchema.safeParse({
      email: String(form.get("email") || "").trim().toLowerCase(),
      password: String(form.get("password") || "").trim(),
      role: String(form.get("role") || "USER"),
      twoStepEnabled: form.get("twoStepEnabled") === "on",
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(issue?.message || "Invalid payload", 400);
    }

    const loginId = parsed.data.email;

    await prisma.user.create({
      data: {
        loginId,
        passwordHash: await hashPassword(parsed.data.password),
        role: parsed.data.role,
        email: parsed.data.email,
        twoStepEnabled: parsed.data.twoStepEnabled,
        status: "ACTIVE",
        subscriptionType: "CREDIT",
        creditsRemaining: 0,
      },
    });

    return ok({ created: true }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("Email already exists", 409);
    }
    return safeServerError();
  }
}

export function GET() {
  return fail("Method not allowed", 405);
}
