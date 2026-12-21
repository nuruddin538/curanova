import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { getCurrentUser } from "./auth.controller.js";

const router = Router();

// Get authenticated user's information
router.get("/me", authenticate, getCurrentUser);

export default router;
