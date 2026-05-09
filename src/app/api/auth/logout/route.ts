import { clearAuthCookie } from "@/lib/auth";
import { fail, ok } from "@/lib/api-response";

export async function POST() {
  await clearAuthCookie();
  return ok({ loggedOut: true });
}

export function GET() {
  return fail("Method not allowed", 405);
}
