import * as authService from "../services/auth.service.js";
import { sendSuccess } from "../utils/response.js";

export const login = async (req, res) => {
  const result = await authService.loginAdmin(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Login successful",
    data: result,
  });
};

export const getMe = async (req, res) => {
  const admin = await authService.getAdminProfile(req.admin._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Admin profile fetched successfully",
    data: { admin },
  });
};

export const forgotPassword = async (req, res) => {
  const result = await authService.requestPasswordReset(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: result.message,
    data: { expiresInMinutes: result.expiresInMinutes },
  });
};

export const verifyOtp = async (req, res) => {
  const result = await authService.verifyResetOtp(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: "OTP verified successfully",
    data: result,
  });
};

export const resetPassword = async (req, res) => {
  await authService.resetPasswordWithOtp(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      "Password reset successfully. You can now log in with your new password.",
    data: {},
  });
};
