import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signAuthToken, verifyAuthToken } from "@/lib/token";

const TOKEN_NAME = "session_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signToken(payload: { userId: string; loginId: string; role: "ADMIN" | "USER" }) {
  return signAuthToken(payload);
}

export async function setAuthCookie(token: string) {
  const store = await cookies();
  store.set(TOKEN_NAME, token, {
    httpOnly: true,

    secure: process.env.NODE_ENV === "production",

    sameSite: "lax",

    path: "/",
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.delete(TOKEN_NAME);
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(TOKEN_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/signin");
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || user.status === "DISABLED") redirect("/signin");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}
