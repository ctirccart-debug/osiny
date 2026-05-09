import { QueryType } from "@prisma/client";
import { getEnv } from "@/lib/env";

export class ProviderUnavailableError extends Error {
  constructor(message = "Provider unavailable") {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}

function providerConfig() {
  const { PROVIDER_API_URL: apiUrl, PROVIDER_API_KEY: apiKey } = getEnv();
  return { apiUrl, apiKey };
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

function isJsonResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.toLowerCase().includes("application/json");
}

export async function callProvider(query: string, queryType: QueryType): Promise<unknown> {
  const { apiUrl, apiKey } = providerConfig();
  const type = queryType === "MOBILE" ? "number" : "aadhaar";
  const url = new URL(apiUrl);
  url.searchParams.set("type", type);
  url.searchParams.set("value", query);
  console.info("[provider] url_called", { origin: url.origin, path: url.pathname, type });

  const maxAttempts = 3;
  const timeoutMs = 12000;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const startedAt = Date.now();
    try {
      console.info("[provider] request_started", { attempt, type });
      const response = await fetchWithTimeout(
        url.toString(),
        {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
            Accept: "application/json",
          },
        },
        timeoutMs
      );

      const latency = Date.now() - startedAt;
      console.info("[provider] response", { attempt, type, status: response.status, latencyMs: latency });

      if (!response.ok) {
        if (attempt < maxAttempts && response.status >= 500) continue;
        throw new ProviderUnavailableError();
      }

      if (!isJsonResponse(response)) {
        if (attempt < maxAttempts) continue;
        throw new ProviderUnavailableError();
      }

      const body = (await response.json().catch(() => null)) as unknown;
      if (!body || typeof body !== "object") {
        if (attempt < maxAttempts) continue;
        throw new ProviderUnavailableError();
      }

      return body;
    } catch (error) {
      const latency = Date.now() - startedAt;
      console.warn("[provider] request_failed", { attempt, type, latencyMs: latency });

      if (attempt >= maxAttempts) {
        if (error instanceof ProviderUnavailableError) throw error;
        throw new ProviderUnavailableError();
      }
    }
  }

  throw new ProviderUnavailableError();
}
