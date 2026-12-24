import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import {
  getMyProfile,
  updateMyProfile,
  uploadProfileAvatar,
} from "../controllers/user-profile.controller.js";

const router = Router();

// All profile endpoints require authentication.
router.use(authenticate);

// Current user's profile
router.get("/me", getMyProfile);

// Update phone number, bio, and avatar URL
router.patch("/me", updateMyProfile);

// Upload avatar to ImgBB
router.post("/avatar", uploadProfileAvatar);

export default router;
