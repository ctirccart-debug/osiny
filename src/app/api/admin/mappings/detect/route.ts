import { NextResponse } from "next/server";
import { callProvider } from "@/services/provider.service";
import { QueryType } from "@prisma/client";

function extractKeys(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object") {
    return [];
  }

  const entries = Object.entries(obj as Record<string, unknown>);
  const keys: string[] = [];

  for (const [key, value] of entries) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    keys.push(fullKey);

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      keys.push(...extractKeys(value, fullKey));
    }
  }

  return keys;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const query = String(body?.query || "").trim();

    if (!query) {
      return NextResponse.json(
        {
          success: false,
          message: "Demo query required",
        },
        { status: 400 },
      );
    }

    const providerResponse = await callProvider(query, QueryType.MOBILE);

    const fields = Array.from(
      new Set(
        extractKeys(providerResponse),
      ),
    ).sort();

    return NextResponse.json({
      success: true,
      fields,
      preview: providerResponse,
    });
  } catch (error) {
    console.error("[mapping_detect_failed]", error);

    return NextResponse.json(
      {
        success: false,
        message: "Detection failed",
      },
      { status: 500 },
    );
  }
}
