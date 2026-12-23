import { z } from "zod";
import { LEAD_STAGES } from "../constants/crm.js";
import { objectIdSchema } from "./common.validator.js";

export const updateLeadStageSchema = z.object({
  params: z.object({
    id: objectIdSchema("lead ID"),
  }),
  body: z.object({
    stage: z.enum(LEAD_STAGES, {
      error: `Stage must be one of: ${LEAD_STAGES.join(", ")}`,
    }),
  }),
});
