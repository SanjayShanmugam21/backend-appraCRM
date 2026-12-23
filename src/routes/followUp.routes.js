import { Router } from "express";
import {
  listFollowUps,
  createFollowUp,
  updateFollowUp,
  completeFollowUp,
} from "../controllers/followUp.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  listFollowUpsSchema,
  createFollowUpSchema,
  updateFollowUpSchema,
  completeFollowUpSchema,
} from "../validators/followUp.validator.js";

const router = Router();

// All follow-up routes require Admin authentication
router.use(protect);

router.get("/", validate(listFollowUpsSchema), listFollowUps);
router.post("/", validate(createFollowUpSchema), createFollowUp);
router.patch("/:id", validate(updateFollowUpSchema), updateFollowUp);
router.patch(
  "/:id/complete",
  validate(completeFollowUpSchema),
  completeFollowUp
);

export default router;
