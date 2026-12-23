import { Router } from "express";
import { getDashboard } from "../controllers/dashboard.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protected dashboard endpoint
router.use(protect);
router.get("/", getDashboard);

export default router;
