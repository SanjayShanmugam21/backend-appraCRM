import { z } from "zod";
import { ACTIVITY_TYPES } from "../constants/crm.js";
import { objectIdSchema } from "./common.validator.js";

export const getLeadNotesSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
});

export const addLeadNoteSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
  body: z.object({
    note: z
      .string({ error: "Note content is required" })
      .trim()
      .min(1, "Note cannot be empty")
      .max(2000, "Note cannot exceed 2000 characters"),
  }),
});

export const getLeadActivitiesSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
  query: z.object({
    activityType: z.enum(ACTIVITY_TYPES).optional(),
  }),
});
