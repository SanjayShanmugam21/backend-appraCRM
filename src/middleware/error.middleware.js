import ApiError from "../utils/ApiError.js";

export const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    errors: [],
  });
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Malformed JSON request body
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload";
    errors = [];
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    errors = [];
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error (e.g. unique email)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || "field";
    statusCode = 409;
    message = `A record with this ${duplicateField} already exists`;
    errors = [
      {
        field: duplicateField,
        message: `${duplicateField} must be unique`,
      },
    ];
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
    errors = [];
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token has expired";
    errors = [];
  }

  // Log unexpected server errors internally without leaking details to client
  if (statusCode >= 500 && !(err instanceof ApiError)) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
    message = "Internal server error";
    errors = [];
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
