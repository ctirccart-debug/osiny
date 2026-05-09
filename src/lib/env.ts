import { z } from "zod";

const envSchema = z.object({
  JWT_SECRET: z.string().min(12),
  DATABASE_URL: z.string().min(1),
  PROVIDER_API_URL: z.string().url(),
  PROVIDER_API_KEY: z.string().min(1),
});

type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;
let startupValidated = false;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid environment configuration: ${message}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function validateEnvOnStartup() {
  if (startupValidated) return;
  try {
    getEnv();
    console.info("[startup] environment validation passed");
    startupValidated = true;
  } catch {
    console.error("[startup] environment validation failed");
    throw new Error("Server misconfiguration");
  }
}
