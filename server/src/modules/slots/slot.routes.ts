import { Router } from "express";

import { USER_ROLES } from "../../config/constants.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";

import {
  createSlot,
  getMySlots,
  getAvailableSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
} from "./slot.controller.js";

const router = Router();

// ============================================
// PUBLIC ROUTES
// ============================================

router.get("/available", getAvailableSlots);
router.get("/:slotId", getSlotById);

// ============================================
// AUTHENTICATED DOCTOR ROUTES
// ============================================

router.get("/my", authenticate, authorize(USER_ROLES.DOCTOR), getMySlots);

router.post("/", authenticate, authorize(USER_ROLES.DOCTOR), createSlot);

router.patch(
  "/:slotId",
  authenticate,
  authorize(USER_ROLES.DOCTOR),
  updateSlot
);

router.delete(
  "/:slotId",
  authenticate,
  authorize(USER_ROLES.DOCTOR),
  deleteSlot
);

export default router;
