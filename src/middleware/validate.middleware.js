import ApiError from "../utils/ApiError.js";

/**
 * Reusable Zod request validator.
 * Schema shape: z.object({ body?, params?, query? })
 * Parsed values are attached to req.validated (Express 5 keeps req.query read-only).
 */
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body ?? {},
    params: req.params,
    query: req.query,
  });

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join(".") || issue.path.join("."),
      message: issue.message,
    }));
    return next(new ApiError(400, "Validation failed", errors));
  }

  req.validated = result.data;

  // Keep req.body aligned with trimmed/coerced body values
  if (result.data.body !== undefined) {
    req.body = result.data.body;
  }

  return next();
};
