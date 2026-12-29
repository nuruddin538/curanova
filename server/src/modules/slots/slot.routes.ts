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

// Keep the fixed /my path before /:slotId so Express does not treat "my"
// as a slot ID and return an invalid ObjectId response.
router.get("/my", authenticate, authorize(USER_ROLES.DOCTOR), getMySlots);
router.get("/:slotId", getSlotById);

// ============================================
// AUTHENTICATED DOCTOR ROUTES
// ============================================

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
