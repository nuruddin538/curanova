import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/user-profile.controller.js";

const router = Router();

// All profile routes require authentication.
router.use(authenticate);

// Get authenticated user's profile.
router.get("/me", getMyProfile);

// Update authenticated user's profile.
router.patch("/me", updateMyProfile);

export default router;
