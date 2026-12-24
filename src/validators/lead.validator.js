import { z } from "zod";
import { LEAD_STAGES, MAIN_REQUIREMENTS } from "../constants/crm.js";
import { objectIdSchema, optionalEmailSchema } from "./common.validator.js";

const SORTABLE_LEAD_FIELDS = [
  "createdAt",
  "updatedAt",
  "contactName",
  "company",
  "expectedValue",
  "nextFollowUp",
  "stage",
];

const optionalDateSchema = z.preprocess(
  (val) => {
    if (val === "" || val === undefined) return undefined;
    if (val === null) return null;
    return val;
  },
  z
    .union([
      z.null(),
      z
        .string()
        .refine((s) => !Number.isNaN(Date.parse(s)), {
          message: "Please provide a valid date",
        })
        .transform((s) => new Date(s)),
    ])
    .optional()
);

export const listLeadsSchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
    stage: z.enum(LEAD_STAGES).optional(),
    owner: objectIdSchema("owner ID").optional(),
    source: z.string().trim().max(60).optional(),
    mainRequirement: z.enum(MAIN_REQUIREMENTS, {
      error: `Main requirement must be one of: ${MAIN_REQUIREMENTS.join(", ")}`,
    }).optional(),
    sortBy: z.enum(SORTABLE_LEAD_FIELDS).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
});

export const createLeadSchema = z.object({
  body: z.object({
    contactName: z
      .string({ error: "Contact name is required" })
      .trim()
      .min(1, "Contact name is required")
      .max(120, "Contact name cannot exceed 120 characters"),
    company: z
      .string()
      .trim()
      .max(150, "Company name cannot exceed 150 characters")
      .optional(),
    phone: z
      .string({ error: "Phone number is required" })
      .trim()
      .min(1, "Phone number is required")
      .max(20, "Phone number cannot exceed 20 characters"),
    email: optionalEmailSchema,
    source: z
      .string()
      .trim()
      .min(1, "Source cannot be empty")
      .max(60, "Source cannot exceed 60 characters")
      .optional(),
    expectedValue: z
      .coerce.number({ error: "Expected value must be a number" })
      .min(0, "Expected value cannot be negative")
      .optional(),
    owner: objectIdSchema("owner ID"),
    mainRequirement: z.enum(MAIN_REQUIREMENTS, {
      error: `Main requirement is required and must be one of: ${MAIN_REQUIREMENTS.join(", ")}`,
    }),
    requirement: z
      .string()
      .trim()
      .max(2000, "Requirement cannot exceed 2000 characters")
      .optional(),
    nextFollowUp: optionalDateSchema,
  }),
});

export const getLeadSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
});

export const updateLeadSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
  body: z
    .object({
      contactName: z
        .string()
        .trim()
        .min(1, "Contact name cannot be empty")
        .max(120, "Contact name cannot exceed 120 characters")
        .optional(),
      company: z
        .string()
        .trim()
        .max(150, "Company name cannot exceed 150 characters")
        .optional(),
      phone: z
        .string()
        .trim()
        .min(1, "Phone number cannot be empty")
        .max(20, "Phone number cannot exceed 20 characters")
        .optional(),
      email: optionalEmailSchema.nullable(),
      source: z
        .string()
        .trim()
        .min(1, "Source cannot be empty")
        .max(60, "Source cannot exceed 60 characters")
        .optional(),
      expectedValue: z
        .coerce.number({ error: "Expected value must be a number" })
        .min(0, "Expected value cannot be negative")
        .optional(),
      owner: objectIdSchema("owner ID").optional(),
      mainRequirement: z
        .enum(MAIN_REQUIREMENTS, {
          error: `Main requirement must be one of: ${MAIN_REQUIREMENTS.join(", ")}`,
        })
        .optional(),
      requirement: z
        .string()
        .trim()
        .max(2000, "Requirement cannot exceed 2000 characters")
        .optional(),
      nextFollowUp: optionalDateSchema,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

export const archiveLeadSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
});
