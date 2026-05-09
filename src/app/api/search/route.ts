import { getSession } from "@/lib/auth";
import { canUserSearch, checkSearchAbuse, getUserThrottle, isCooldownActive, runSearch } from "@/services/search.service";
import { fail, enforceRequestSize } from "@/lib/api-response";
import { handleDbRouteError } from "@/lib/db-safety";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    if (enforceRequestSize(request, 2048)) return fail("Request too large", 413);

    const session = await getSession();
    if (!session) return fail("Unauthorized", 401);
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("Unauthorized", 401);
    const eligibility = await canUserSearch(user);
    if (!eligibility.ok) {
      console.warn("[search] denied", { userId: user.id, reason: eligibility.message });
      console.info("[credits] submit_block_reason", { userId: user.id, reason: eligibility.message });
      return fail(eligibility.message, 403);
    }

    const abuse = await checkSearchAbuse(user.id);
    if (!abuse.ok) {
      console.warn("[search] blocked", { userId: user.id, reason: abuse.message });
      return fail(abuse.message, 429);
    }

    const throttleSeconds = await getUserThrottle(user);
    const cooldownApplied = await isCooldownActive(user.id, throttleSeconds);
    if (cooldownApplied) {
      console.warn("[search] cooldown_block", { userId: user.id, throttleSeconds });
      return fail("Cooldown active", 429);
    }

    const form = await request.formData();
    const query = String(form.get("query") || "").trim();
    const result = await runSearch(user, query, {
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
      cooldownApplied,
    });

    const status = result.success
    ? 200
    : result.message === "Provider unavailable"
      ? 503
      : result.message === "Only 10-digit mobile or 12-digit ID accepted"
        ? 400
        : 404;

    console.info("[search] api_response", {
      userId: user.id,
      status,
      responseType: result.success ? result.type : result.message,
    });

    const response = Response.json(result, { status });
    response.headers.set("x-throttle-seconds", String(throttleSeconds));
    response.headers.set("x-cooldown-until", String(Date.now() + throttleSeconds * 1000));
    return response;
  } catch (error) {
    return handleDbRouteError(error);
  }
}

export function GET() {
  return fail("Method not allowed", 405);
}
