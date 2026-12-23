import { Router } from "express";
import {
  login,
  getMe,
  forgotPassword,
  verifyOtp,
  resetPassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  loginRateLimiter,
  forgotPasswordRateLimiter,
  otpVerifyRateLimiter,
} from "../middleware/rateLimit.middleware.js";
import {
  loginSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} from "../validators/auth.validator.js";

const router = Router();

// Public endpoints (rate-limited, no public admin registration)
router.post("/login", loginRateLimiter, validate(loginSchema), login);
router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
);
router.post(
  "/verify-otp",
  otpVerifyRateLimiter,
  validate(verifyOtpSchema),
  verifyOtp
);
router.post(
  "/reset-password",
  otpVerifyRateLimiter,
  validate(resetPasswordSchema),
  resetPassword
);

// Protected endpoint — verifies Bearer JWT
router.get("/me", protect, getMe);

export default router;
