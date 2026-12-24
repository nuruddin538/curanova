import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { getCurrentUser } from "./auth.controller.js";

const router = Router();

/**
 * GET /me
 * Returns the currently authenticated user's backend profile.
 */
router.get("/me", authenticate, getCurrentUser);

export default router;
