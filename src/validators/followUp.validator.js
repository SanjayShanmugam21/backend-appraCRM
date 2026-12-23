import { z } from "zod";
import { FOLLOW_UP_STATUSES } from "../constants/crm.js";
import { objectIdSchema } from "./common.validator.js";

const validDateString = z
  .string({ error: "scheduledAt date and time is required" })
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid date and time for scheduledAt",
  })
  .transform((val) => new Date(val));

export const listFollowUpsSchema = z.object({
  query: z.object({
    bucket: z.enum(["today", "overdue", "upcoming"]).optional(),
    status: z.enum(FOLLOW_UP_STATUSES).optional(),
    lead: objectIdSchema("lead ID").optional(),
    includeArchived: z.enum(["true", "false"]).optional(),
  }),
});

export const createFollowUpSchema = z.object({
  body: z.object({
    lead: objectIdSchema("lead ID"),
    scheduledAt: validDateString,
    description: z
      .string({ error: "Follow-up description is required" })
      .trim()
      .min(1, "Follow-up description cannot be empty")
      .max(500, "Description cannot exceed 500 characters"),
  }),
});

export const updateFollowUpSchema = z.object({
  params: z.object({
    id: objectIdSchema("follow-up ID"),
  }),
  body: z
    .object({
      scheduledAt: validDateString.optional(),
      description: z
        .string()
        .trim()
        .min(1, "Follow-up description cannot be empty")
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
      status: z.enum(["CANCELLED"]).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field (scheduledAt, description, or status) is required",
    }),
});

export const completeFollowUpSchema = z.object({
  params: z.object({
    id: objectIdSchema("follow-up ID"),
  }),
});
