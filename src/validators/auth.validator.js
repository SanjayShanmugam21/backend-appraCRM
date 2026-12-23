import { z } from "zod";

const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .min(1, "Email is required")
  .email("Please provide a valid email address")
  .transform((val) => val.toLowerCase());

const otpField = z
  .string({ error: "OTP is required" })
  .trim()
  .regex(/^\d{4}$/, "OTP must be a 4-digit number");

export const loginSchema = z.object({
  body: z.object({
    email: emailField,
    password: z
      .string({ error: "Password is required" })
      .min(1, "Password is required"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: emailField,
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    email: emailField,
    otp: otpField,
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    email: emailField,
    otp: otpField,
    newPassword: z
      .string({ error: "New password is required" })
      .min(8, "New password must be at least 8 characters long")
      .max(128, "New password cannot exceed 128 characters"),
  }),
});
