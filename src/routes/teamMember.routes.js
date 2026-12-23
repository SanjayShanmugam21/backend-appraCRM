import { Router } from "express";
import {
  listTeamMembers,
  getTeamMember,
  createTeamMember,
  updateTeamMember,
  updateTeamMemberStatus,
} from "../controllers/teamMember.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  listTeamMembersSchema,
  getTeamMemberSchema,
  createTeamMemberSchema,
  updateTeamMemberSchema,
  updateTeamMemberStatusSchema,
} from "../validators/teamMember.validator.js";

const router = Router();

// All team member routes require Admin authentication
router.use(protect);

router.get("/", validate(listTeamMembersSchema), listTeamMembers);
router.post("/", validate(createTeamMemberSchema), createTeamMember);
router.get("/:id", validate(getTeamMemberSchema), getTeamMember);
router.patch("/:id", validate(updateTeamMemberSchema), updateTeamMember);
router.patch(
  "/:id/status",
  validate(updateTeamMemberStatusSchema),
  updateTeamMemberStatus
);

export default router;
