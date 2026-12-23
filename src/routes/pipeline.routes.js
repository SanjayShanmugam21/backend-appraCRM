import { Router } from "express";
import { getPipeline } from "../controllers/pipeline.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protected pipeline endpoint
router.use(protect);
router.get("/", getPipeline);

export default router;
