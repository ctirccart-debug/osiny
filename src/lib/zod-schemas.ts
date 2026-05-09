import { z } from "zod";

export const loginSchema = z.object({
  loginId: z.string().trim().email(),
  password: z.string().trim().min(6).max(72).refine((v) => !/\s/.test(v)),
});

export const searchSchema = z.object({
  query: z.string().trim().regex(/^(\d{10}|\d{12})$/),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().trim().min(6).max(72),
  newPassword: z.string().trim().min(6).max(72).refine((v) => !/\s/.test(v)),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().trim().min(6).max(72).refine((v) => !/\s/.test(v)),
  role: z.enum(["USER", "ADMIN"]).default("USER"),
  twoStepEnabled: z.boolean().optional().default(false),
});

export const updateUserSchema = z.object({
  subscriptionType: z.enum(["CREDIT", "MONTHLY", "CUSTOM_DAYS", "LIFETIME"]).default("CREDIT"),
  creditsRemaining: z.coerce.number().int().min(0).max(100000),
  isDisabled: z.boolean(),
  resetPassword: z.string().trim().max(72),
  email: z.string().email().optional().or(z.literal("")),
});

export const settingsSchema = z.object({
  defaultThrottle: z.coerce.number().int().min(1).max(600),
  globalCooldownSeconds: z.coerce.number().int().min(1).max(600),
  maxSearchesPerMinute: z.coerce.number().int().min(1).max(1000),
  maxFailedSearchesPerMinute: z.coerce.number().int().min(1).max(1000),
  maintenanceMode: z.boolean(),
});
