import { Prisma } from "@prisma/client";
import { fail } from "@/lib/api-response";

export function isPrismaKnownError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

export function handleDbRouteError(error: unknown) {
  if (isPrismaKnownError(error)) {
    console.error("[db] known_error", { code: error.code });
    return fail("Database operation failed", 500);
  }
  console.error("[db] unknown_error");
  return fail("Request failed", 500);
}
