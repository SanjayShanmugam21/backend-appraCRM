import mongoose from "mongoose";
import { z } from "zod";

export const objectIdSchema = (label = "ID") =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: `Invalid ${label}`,
    });

export const idParamSchema = z.object({
  params: z.object({
    id: objectIdSchema("ID"),
  }),
});

// Converts "" to undefined so optional email fields stay clean for sparse unique indexes
export const optionalEmailSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
  z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .transform((val) => val.toLowerCase())
    .optional()
);
