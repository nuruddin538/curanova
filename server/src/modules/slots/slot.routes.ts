import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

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

// GET /api/v1/slots/available
router.get("/available", getAvailableSlots);

// ============================================
// AUTHENTICATED DOCTOR ROUTES
// ============================================

// GET /api/v1/slots/my
router.get("/my", authenticate, getMySlots);

// POST /api/v1/slots
router.post("/", authenticate, createSlot);

// PATCH /api/v1/slots/:slotId
router.patch("/:slotId", authenticate, updateSlot);

// DELETE /api/v1/slots/:slotId
router.delete("/:slotId", authenticate, deleteSlot);

// ============================================
// PUBLIC SINGLE SLOT ROUTE
// ============================================

// GET /api/v1/slots/:slotId
router.get("/:slotId", getSlotById);

export default router;
