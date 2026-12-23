import { z } from "zod";
import { objectIdSchema, optionalEmailSchema } from "./common.validator.js";

const nameField = z
  .string({ error: "Name is required" })
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(100, "Name cannot exceed 100 characters");

const phoneField = z
  .string()
  .trim()
  .max(20, "Phone number cannot exceed 20 characters")
  .optional();

export const listTeamMembersSchema = z.object({
  query: z.object({
    activeOnly: z.enum(["true", "false"]).optional(),
    isActive: z.enum(["true", "false"]).optional(),
    search: z.string().trim().max(100).optional(),
  }),
});

export const createTeamMemberSchema = z.object({
  body: z.object({
    name: nameField,
    email: optionalEmailSchema,
    phone: phoneField,
  }),
});

export const updateTeamMemberSchema = z.object({
  params: z.object({
    id: objectIdSchema("team member ID"),
  }),
  body: z
    .object({
      name: nameField.optional(),
      email: optionalEmailSchema.nullable(),
      phone: phoneField,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

export const updateTeamMemberStatusSchema = z.object({
  params: z.object({
    id: objectIdSchema("team member ID"),
  }),
  body: z.object({
    isActive: z.boolean({ error: "isActive must be a boolean (true or false)" }),
  }),
});

export const getTeamMemberSchema = z.object({
  params: z.object({
    id: objectIdSchema("team member ID"),
  }),
});
