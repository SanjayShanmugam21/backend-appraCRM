import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Admin } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import {
  isSmtpConfigured,
  sendPasswordResetOtpEmail,
} from "../utils/mailer.js";

const PASSWORD_SALT_ROUNDS = 12;
const OTP_SALT_ROUNDS = 10;
const MAX_OTP_ATTEMPTS = 5;

const generateToken = (admin) => {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      role: "ADMIN",
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      algorithm: "HS256",
    }
  );
};

const clearResetOtp = (admin) => {
  admin.resetOtpHash = null;
  admin.resetOtpExpiresAt = null;
  admin.resetOtpAttempts = 0;
};

const verifyAdminOtpRecord = async (email, otp) => {
  const admin = await Admin.findOne({ email }).select(
    "+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts"
  );

  if (!admin || !admin.resetOtpHash || !admin.resetOtpExpiresAt) {
    throw new ApiError(400, "Invalid or expired OTP");
  }

  if (admin.resetOtpExpiresAt.getTime() < Date.now()) {
    clearResetOtp(admin);
    await admin.save();
    throw new ApiError(400, "OTP has expired. Please request a new OTP.");
  }

  if (admin.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
    clearResetOtp(admin);
    await admin.save();
    throw new ApiError(
      400,
      "Too many invalid OTP attempts. Please request a new OTP."
    );
  }

  const isOtpValid = await bcrypt.compare(otp, admin.resetOtpHash);

  if (!isOtpValid) {
    admin.resetOtpAttempts += 1;

    if (admin.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      clearResetOtp(admin);
      await admin.save();
      throw new ApiError(
        400,
        "Too many invalid OTP attempts. Please request a new OTP."
      );
    }

    await admin.save();
    const remaining = MAX_OTP_ATTEMPTS - admin.resetOtpAttempts;
    throw new ApiError(
      400,
      `Invalid OTP. ${remaining} attempt(s) remaining.`
    );
  }

  return admin;
};

export const loginAdmin = async ({ email, password }) => {
  // passwordHash has select: false, so opt in strictly for credential check
  const admin = await Admin.findOne({ email }).select("+passwordHash");

  // Always return the same generic error to prevent email enumeration
  if (!admin) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = generateToken(admin);

  return {
    token,
    expiresIn: env.JWT_EXPIRES_IN,
    admin: admin.toJSON(), // strips passwordHash & OTP fields safely
  };
};

export const getAdminProfile = async (adminId) => {
  const admin = await Admin.findById(adminId);

  if (!admin) {
    throw new ApiError(404, "Admin not found");
  }

  return admin.toJSON();
};

export const requestPasswordReset = async ({ email }) => {
  // Fail before DB lookup so missing SMTP config never leaks whether email exists
  if (!isSmtpConfigured()) {
    throw new ApiError(
      503,
      "Email service is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env."
    );
  }

  const genericMessage =
    "If an admin account with that email exists, a 4-digit OTP has been sent.";

  const admin = await Admin.findOne({ email }).select(
    "+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts"
  );

  if (!admin) {
    return { message: genericMessage, expiresInMinutes: env.OTP_EXPIRY_MINUTES };
  }

  // Cryptographically secure 4-digit OTP (1000 to 9999)
  const otp = crypto.randomInt(1000, 10000).toString();
  const expiresInMinutes = env.OTP_EXPIRY_MINUTES;

  admin.resetOtpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  admin.resetOtpExpiresAt = new Date(
    Date.now() + expiresInMinutes * 60 * 1000
  );
  admin.resetOtpAttempts = 0;
  await admin.save();

  try {
    await sendPasswordResetOtpEmail({
      to: admin.email,
      name: admin.name,
      otp,
      expiresInMinutes,
    });
  } catch (error) {
    // Do not leave an undelivered OTP active in the database
    clearResetOtp(admin);
    await admin.save();
    console.error("Failed to send password reset OTP email:", error.message);
    throw new ApiError(
      502,
      "Failed to send OTP email. Please check SMTP settings and try again."
    );
  }

  return {
    message: genericMessage,
    expiresInMinutes,
  };
};

export const verifyResetOtp = async ({ email, otp }) => {
  await verifyAdminOtpRecord(email, otp);
  return { verified: true };
};

export const resetPasswordWithOtp = async ({ email, otp, newPassword }) => {
  const admin = await verifyAdminOtpRecord(email, otp);

  admin.passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
  // Single-use OTP: wipe immediately after reset
  clearResetOtp(admin);
  await admin.save();

  return { reset: true };
};
