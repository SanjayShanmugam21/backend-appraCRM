import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Admin } from "../models/index.js";
import ApiError from "../utils/ApiError.js";

/**
 * Protects private CRM routes by verifying the Bearer JWT token
 * and attaching the authenticated Admin document to req.admin.
 */
export const protect = async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(401, "Authentication required. Please log in."));
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return next(new ApiError(401, "Authentication token is missing."));
  }

  // Invalid or expired tokens are caught and formatted by errorHandler
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
  });

  if (!decoded?.sub || decoded.role !== "ADMIN") {
    return next(new ApiError(401, "Invalid authentication token."));
  }

  const admin = await Admin.findById(decoded.sub);

  if (!admin) {
    return next(new ApiError(401, "Admin account no longer exists."));
  }

  req.admin = admin;
  return next();
};
