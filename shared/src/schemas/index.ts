import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../types/index.js";

// ─── Language ─────────────────────────────────────────────────────────────────

export const LanguageSchema = z.enum(
  SUPPORTED_LANGUAGES as [string, ...string[]]
);

// ─── POST /v1/subscriptions ───────────────────────────────────────────────────

export const SubscribeBodySchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100)
      .regex(/^[\p{L}\s'-]+$/u, "Name contains invalid characters"),
    email: z.string().email("Invalid email address").max(254).toLowerCase(),
    state: z.string().min(2).max(50),
    district: z.string().min(2).max(100),
    village: z.string().min(2).max(100),
    crop: z.string().min(2).max(50),
    language: LanguageSchema,
    consent: z.literal(true, {
      errorMap: () => ({ message: "Consent must be true to subscribe" }),
    }),
  })
  .strict(); // reject unknown fields

export type SubscribeBody = z.infer<typeof SubscribeBodySchema>;

// ─── PATCH /v1/me ─────────────────────────────────────────────────────────────

export const UpdateProfileSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    language: LanguageSchema.optional(),
    alertLevels: z
      .array(z.enum(["LOW", "MEDIUM", "HIGH"]))
      .min(1)
      .optional(),
    alertTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "alertTime must be HH:MM")
      .optional(),
    pausedUntil: z.string().datetime().optional(),
  })
  .strict();

export type UpdateProfileBody = z.infer<typeof UpdateProfileSchema>;

// ─── POST /v1/me/fields ───────────────────────────────────────────────────────

export const AddFieldSchema = z
  .object({
    state: z.string().min(2).max(50),
    district: z.string().min(2).max(100),
    village: z.string().min(2).max(100),
    crop: z.string().min(2).max(50),
    growthStage: z.string().max(50).optional(),
  })
  .strict();

export type AddFieldBody = z.infer<typeof AddFieldSchema>;

// ─── PUT /v1/me/fields/{fieldId} ──────────────────────────────────────────────

export const UpdateFieldSchema = z
  .object({
    village: z.string().min(2).max(100).optional(),
    crop: z.string().min(2).max(50).optional(),
    growthStage: z.string().max(50).optional(),
  })
  .strict();

export type UpdateFieldBody = z.infer<typeof UpdateFieldSchema>;

// ─── GET /v1/risk query params ────────────────────────────────────────────────

export const RiskQuerySchema = z.object({
  state: z.string().min(2).max(50),
  district: z.string().min(2).max(100),
  village: z.string().min(2).max(100).optional(),
  crop: z.string().min(2).max(50),
});

export type RiskQuery = z.infer<typeof RiskQuerySchema>;

// ─── PUT /v1/admin/guidance/{id} ─────────────────────────────────────────────

export const GuidanceBodySchema = z
  .object({
    crop: z.string().min(2).max(50),
    state: z.string().min(2).max(50),
    templateEn: z.string().min(10).max(2000),
    templateHi: z.string().min(10).max(2000),
    sourceCitation: z.string().min(5).max(500),
    effectiveFrom: z.string().datetime(),
    effectiveTo: z.string().datetime().optional(),
  })
  .strict();

export type GuidanceBody = z.infer<typeof GuidanceBodySchema>;

// ─── POST /v1/admin/alerts/broadcast ─────────────────────────────────────────

export const BroadcastAlertSchema = z
  .object({
    state: z.string().min(2).max(50),
    district: z.string().min(2).max(100).optional(),
    crop: z.string().min(2).max(50).optional(),
    riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
    message: z.string().min(10).max(500),
  })
  .strict();

export type BroadcastAlertBody = z.infer<typeof BroadcastAlertSchema>;

// ─── OTP Auth ────────────────────────────────────────────────────────────────

export const OtpRequestSchema = z
  .object({
    email: z.string().email().max(254).toLowerCase(),
  })
  .strict();

export const OtpVerifySchema = z
  .object({
    email: z.string().email().max(254).toLowerCase(),
    otp: z.string().length(6).regex(/^\d{6}$/, "OTP must be 6 digits"),
    session: z.string().min(1),
  })
  .strict();

// ─── Pagination ───────────────────────────────────────────────────────────────

export const PaginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  nextToken: z.string().optional(),
});
