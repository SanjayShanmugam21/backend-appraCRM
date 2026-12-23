import { Router } from "express";
import {
  listLeads,
  createLead,
  getLead,
  updateLead,
  archiveLead,
} from "../controllers/lead.controller.js";
import {
  getNotes,
  addNote,
  getActivities,
} from "../controllers/note.controller.js";
import { updateStage } from "../controllers/pipeline.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  listLeadsSchema,
  createLeadSchema,
  getLeadSchema,
  updateLeadSchema,
  archiveLeadSchema,
} from "../validators/lead.validator.js";
import {
  getLeadNotesSchema,
  addLeadNoteSchema,
  getLeadActivitiesSchema,
} from "../validators/note.validator.js";
import { updateLeadStageSchema } from "../validators/pipeline.validator.js";

const router = Router();

// All lead routes require Admin authentication
router.use(protect);

router.get("/", validate(listLeadsSchema), listLeads);
router.post("/", validate(createLeadSchema), createLead);
router.get("/:id", validate(getLeadSchema), getLead);
router.patch("/:id", validate(updateLeadSchema), updateLead);
router.patch("/:id/stage", validate(updateLeadStageSchema), updateStage);
router.patch("/:id/archive", validate(archiveLeadSchema), archiveLead);

// Notes & Activities (nested under a lead)
router.get("/:id/notes", validate(getLeadNotesSchema), getNotes);
router.post("/:id/notes", validate(addLeadNoteSchema), addNote);
router.get(
  "/:id/activities",
  validate(getLeadActivitiesSchema),
  getActivities
);

export default router;
