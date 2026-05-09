import { requireUser } from "@/lib/auth";
import { fail, ok, safeServerError } from "@/lib/api-response";

import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireUser();
    const history = await prisma.searchLog.findMany({
      where: { userId: user.id },
      orderBy: { searchedAt: "desc" },
      take: 8,
      select: { id: true, query: true, success: true, searchedAt: true, providerStatus: true },
    });
    return ok({ history });
  } catch {
    return safeServerError();
  }
}

export function POST() {
  return fail("Method not allowed", 405);
}
