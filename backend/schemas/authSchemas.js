import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required."),
    email: z.string().trim().email("Invalid email address format."),
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().optional(),
    plan: z.string().optional(),
    avatar: z.string().optional(),
  })
  .refine(
    (data) => !data.confirmPassword || data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address format."),
  password: z.string().min(1, "Password is required."),
});

export const sendOtpSchema = z.object({
  email: z.string().trim().email("Invalid email address format."),
  mode: z.enum(["login", "signup", "reset"]).optional().default("login"),
  name: z.string().optional(),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().email("Invalid email address format."),
  otp: z.string().trim().length(6, "Verification code must be exactly 6 digits."),
  mode: z.enum(["login", "signup", "reset"]).optional().default("login"),
  name: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Invalid email address format."),
});

export const verifyResetCodeSchema = z.object({
  email: z.string().trim().email("Invalid email address format."),
  otp: z.string().trim().length(6, "Reset code must be 6 digits."),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().trim().email("Invalid email address format."),
    otp: z.string().trim().length(6, "Reset code must be 6 digits."),
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => !data.confirmPassword || data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

export const settingsProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").optional(),
  avatar: z.string().trim().optional(),
  phoneNumber: z.string().trim().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  });

export const changeEmailRequestSchema = z.object({
  newEmail: z.string().trim().email("Invalid email address format."),
  currentPassword: z.string().min(1, "Current password is required."),
});

export const changeEmailVerifySchema = z.object({
  newEmail: z.string().trim().email("Invalid email address format."),
  otp: z.string().trim().length(6, "Verification code must be 6 digits."),
});

export const phoneSchema = z.object({
  phoneNumber: z.string().trim().optional().nullable(),
  remove: z.boolean().optional(),
});

export const preferencesSchema = z.object({
  language: z.string().optional(),
  appearance: z.string().optional(),
  autoplayNext: z.boolean().optional(),
  autoplayPreviews: z.boolean().optional(),
  defaultQuality: z.string().optional(),
  subtitlesEnabled: z.boolean().optional(),
  playbackSpeed: z.string().optional(),
  dataSaver: z.boolean().optional(),
  personalizedRecommendations: z.boolean().optional(),
  aiPersonalization: z.boolean().optional(),
  reducedAnimations: z.boolean().optional(),
  notifications: z
    .object({
      newReleases: z.boolean().optional(),
      recommendations: z.boolean().optional(),
      security: z.boolean().optional(),
      marketing: z.boolean().optional(),
      watchlistUpdates: z.boolean().optional(),
    })
    .optional(),
});

export const subscriptionSchema = z.object({
  plan: z.string().optional(),
  status: z.string().optional(),
  startedAt: z.string().datetime({ offset: true }).optional().or(z.date().optional()),
  expiresAt: z.string().datetime({ offset: true }).optional().nullable().or(z.date().optional().nullable()),
  autoRenew: z.boolean().optional(),
});

export default {
  registerSchema,
  loginSchema,
  sendOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  verifyResetCodeSchema,
  resetPasswordSchema,
  settingsProfileSchema,
  changePasswordSchema,
  changeEmailRequestSchema,
  changeEmailVerifySchema,
  phoneSchema,
  preferencesSchema,
  subscriptionSchema,
};
