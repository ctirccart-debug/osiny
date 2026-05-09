import { NextResponse } from "next/server";

export type ApiSuccess<T> = { success: true; data: T };
export type ApiError = { success: false; message: string };
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } satisfies ApiSuccess<T>, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message } satisfies ApiError, { status });
}

export function safeServerError() {
  return fail("Request failed", 500);
}

export function enforceRequestSize(request: Request, maxBytes = 4096) {
  const len = Number(request.headers.get("content-length") || 0);
  return Number.isFinite(len) && len > maxBytes;
}
