import {z} from "zod";
import { createSuccessEnvelopeSchema } from "./api.js";

export const userStatusSchema = z.enum(['active', 'suspended']);
export type UserStatus = z.infer<typeof userStatusSchema>;

export  const userPreferencesSchema = z.object({
  timezone: z.string().min(1).default('UTC'),
  dateFormat: z.string().min(1).default('YYYY-MM-DD'),
  language: z.string().min(2).default('en'),
});

export const userProfileSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  verifiedAt: z.string().datetime().nullable(),
  status: userStatusSchema,
  preferences: userPreferencesSchema,
  createdAt: z.string().datetime(),
});


export type UserProfileDto = z.infer<typeof userProfileSchema>;


export const sessionDtoSchema = z.object({
  id: z.string().min(1),
  userAgent: z.string(),
  ipAddress: z.string(),
  lastActiveAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  isCurrent: z.boolean(),
});


export type SessionDto = z.infer<typeof sessionDtoSchema>;


export const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254);

export const passwordPolicySchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters');

export const registerRequestSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: normalizedEmailSchema,
  password: passwordPolicySchema,
  acceptTerms: z.literal(true, {
    errorMap: () => ({
      message: 'You must accept the Terms of Service and Privacy Policy'
    }),
  }),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(1, 'Password is required').max(128),
  rememberMe: z.boolean().optional().default(false),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const verifyEmailRequestSchema = z.object({
  token: z.string().trim().min(24, 'Invalid verification token').max(256),
});
export type VerifyEmailRequest = z.infer<typeof verifyEmailRequestSchema>;

export const resendVerificationRequestSchema = z.object({
  email: normalizedEmailSchema,
});
export type ResendVerificationRequest = z.infer<typeof resendVerificationRequestSchema>;

export const forgotPasswordRequestSchema = z.object({
  email: normalizedEmailSchema,
});
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordRequestSchema>;

export const resetPasswordRequestSchema = z.object({
  token: z.string().trim().min(24, 'Invalid reset token').max(256),
  newPassword: passwordPolicySchema,
});
export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;


export const authCapabilitiesSchema = z.object({
  googleOAuthEnabled: z.boolean(),
  githubOAuthEnabled: z.boolean(),
  smtpEnabled: z.boolean(),
});

export type AuthCapabilitiesDto = z.infer<typeof authCapabilitiesSchema>;

export const registerResponseSchema = createSuccessEnvelopeSchema(
  z.object({
    user: userProfileSchema,
    verificationRequired: z.literal(true),
  }),
);

export const authUserResponseSchema = createSuccessEnvelopeSchema(
  z.object({
    user: userProfileSchema,
  }),
);

export const sessionListResponseSchema = createSuccessEnvelopeSchema(z.array(sessionDtoSchema));
