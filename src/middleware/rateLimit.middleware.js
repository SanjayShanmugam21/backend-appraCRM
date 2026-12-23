import { rateLimit } from "express-rate-limit";

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // max 10 login attempts per IP per window
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many login attempts. Please try again after 15 minutes.",
      errors: [],
    });
  },
});

export const forgotPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // prevent email spam
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message:
        "Too many OTP requests. Please try again after 15 minutes.",
      errors: [],
    });
  },
});

export const otpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // protect 4-digit OTP against brute-force guessing
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message:
        "Too many OTP verification attempts. Please try again after 15 minutes.",
      errors: [],
    });
  },
});
