import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail, ok, safeServerError } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const enabled = Boolean(body.enabled);

    await prisma.user.update({
      where: { id: user.id },
      data: { twoStepEnabled: enabled },
    });

    return ok({ twoStepEnabled: enabled });
  } catch {
    return safeServerError();
  }
}
