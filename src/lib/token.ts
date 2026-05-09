import { SignJWT, jwtVerify } from "jose";
import { getEnv } from "@/lib/env";

export type AuthToken = { userId: string; loginId: string; role: "ADMIN" | "USER" };

const encoder = new TextEncoder();

function secret() {
  const value = getEnv().JWT_SECRET;
  return encoder.encode(value);
}

export async function signAuthToken(payload: AuthToken) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("osiny-app")
    .setAudience("osiny-users")
    .setExpirationTime("24h")
    .sign(secret());
}

export async function verifyAuthToken(token: string) {
  try {
    const verified = await jwtVerify(token, secret(), {
      issuer: "osiny-app",
      audience: "osiny-users",
      algorithms: ["HS256"],
    });
    const payload = verified.payload as Partial<AuthToken>;
    if (!payload.userId || !payload.loginId || (payload.role !== "ADMIN" && payload.role !== "USER")) {
      return null;
    }
    return payload as AuthToken;
  } catch {
    return null;
  }
}
