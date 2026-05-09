import { QueryType, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NormalizedSearchResponse } from "@/types/search";
import { normalizeProviderResponse } from "@/services/normalize.service";
import { callProvider, ProviderUnavailableError } from "@/services/provider.service";

export function detectQueryType(query: string): QueryType | null {
  if (/^\d{10}$/.test(query)) return "MOBILE";
  if (/^\d{12}$/.test(query)) return "RATION";
  return null;
}

export async function canUserSearch(user: User) {
  const settings = await prisma.settings.findFirst();
  if (settings?.maintenanceMode && user.role !== "ADMIN") {
    return { ok: false, message: "Maintenance mode active" };
  }
  if (user.status !== "ACTIVE") return { ok: false, message: "Account disabled" };
  if (user.subscriptionType === "LIFETIME") return { ok: true, message: "ok" };
  if (user.subscriptionType === "MONTHLY" || user.subscriptionType === "CUSTOM_DAYS") {
    if (user.subscriptionEndsAt && user.subscriptionEndsAt.getTime() < Date.now()) {
      return { ok: false, message: "Subscription expired" };
    }
    return { ok: true, message: "ok" };
  }
  if (user.creditsRemaining > 0) return { ok: true, message: "ok" };
  if (user.subscriptionEndsAt && user.subscriptionEndsAt.getTime() < Date.now()) {
    return { ok: false, message: "Account expired" };
  }
  if (user.creditsRemaining <= 0) return { ok: false, message: "No credits left" };
  return { ok: true, message: "ok" };
}

export async function getUserThrottle(user: User) {
  const settings = await prisma.settings.findFirst();
  return settings?.defaultThrottle ?? settings?.globalCooldownSeconds ?? 10;
}

export async function checkSearchAbuse(userId: string) {
  const settings = await prisma.settings.findFirst();
  const oneMinuteAgo = new Date(Date.now() - 60_000);

  const [totalRecent, failedRecent] = await Promise.all([
    prisma.searchLog.count({ where: { userId, searchedAt: { gte: oneMinuteAgo } } }),
    prisma.searchLog.count({ where: { userId, searchedAt: { gte: oneMinuteAgo }, success: false } }),
  ]);
  const latest = await prisma.searchLog.findFirst({ where: { userId }, orderBy: { searchedAt: "desc" }, select: { searchedAt: true } });

  if (latest && Date.now() - latest.searchedAt.getTime() < 600) {
    return { ok: false, message: "Please wait before next search" };
  }

  if (totalRecent >= (settings?.maxSearchesPerMinute ?? 30)) {
    return { ok: false, message: "Search rate exceeded" };
  }

  if (failedRecent >= (settings?.maxFailedSearchesPerMinute ?? 10)) {
    return { ok: false, message: "Too many failed searches" };
  }

  return { ok: true, message: "ok" };
}

export async function isCooldownActive(userId: string, throttleSeconds: number) {
  const since = new Date(Date.now() - throttleSeconds * 1000);
  const latest = await prisma.searchLog.findFirst({
    where: { userId, searchedAt: { gte: since } },
    orderBy: { searchedAt: "desc" },
    select: { searchedAt: true },
  });
  return Boolean(latest);
}

type RunSearchOptions = { ipAddress?: string | null; cooldownApplied?: boolean };

export async function runSearch(user: User, query: string, options?: RunSearchOptions): Promise<NormalizedSearchResponse> {
  const queryType = detectQueryType(query);
  console.info("[search] query_type_detected", { userId: user.id, queryType: queryType ?? "INVALID" });
  if (!queryType) {
    await prisma.searchLog.create({
      data: {
        userId: user.id,
        query,
        queryType: "UNKNOWN",
        success: false,
        responseTime: 0,
        providerStatus: "validation_failed",
        normalizedType: "invalid",
        cooldownApplied: Boolean(options?.cooldownApplied),
        creditsConsumed: 0,
        ipAddress: options?.ipAddress ?? null,
      },
    });
    return { success: false, message: "Only 10-digit mobile or 12-digit ID accepted" };
  }

  let normalized: NormalizedSearchResponse;
  const start = Date.now();
  console.info("[search] started", { userId: user.id, queryType });

  try {
    const providerResponse = await callProvider(query, queryType);
    normalized = await normalizeProviderResponse(providerResponse, queryType);
  } catch (error) {
    if (error instanceof ProviderUnavailableError) {
      normalized = { success: false, message: "Provider unavailable" };
    } else {
      normalized = { success: false, message: "Provider unavailable" };
    }
  }

  const responseTime = Date.now() - start;
  console.info("[search] completed", { userId: user.id, queryType, success: normalized.success, responseMs: responseTime });

  const creditsConsumed = normalized.success && user.subscriptionType === "CREDIT" && user.creditsRemaining > 0 ? 1 : 0;
  const providerStatus = normalized.success ? "ok" : normalized.message === "Provider unavailable" ? "provider_unavailable" : "not_found";
  const normalizedType = normalized.success ? normalized.type : null;
  console.info("[search] normalized", { userId: user.id, providerStatus, normalizedType });

  await prisma.searchLog.create({
    data: {
      userId: user.id,
      query,
      queryType,
      success: normalized.success,
      responseTime,
      providerStatus,
      normalizedType,
      cooldownApplied: Boolean(options?.cooldownApplied),
      creditsConsumed,
      ipAddress: options?.ipAddress ?? null,
    },
  });

  if (creditsConsumed > 0) {
    const update = await prisma.user.updateMany({
      where: {
        id: user.id,
        status: "ACTIVE",
        subscriptionType: "CREDIT",
        creditsRemaining: {
          gt: 0,
        },
      },

      data: {
        creditsRemaining: {
          decrement: 1,
        },
      },
    });

    if (update.count === 0) {
      console.warn("[search] credit_deduction_skipped", { userId: user.id });
      return { success: false, message: "No credits left" };
    }
  }

  return normalized;
}
