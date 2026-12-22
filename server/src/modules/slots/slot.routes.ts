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
// Public Routes
// ============================================

// GET /slots/available
// Get available slots for patients
router.get("/available", getAvailableSlots);

// GET /slots/:slotId
// Get a single available slot
router.get("/:slotId", getSlotById);

// ============================================
// Authenticated Doctor Routes
// ============================================

// POST /slots
// Create a new slot
router.post("/", authenticate, createSlot);

// GET /slots/my
// Get slots belonging to the authenticated doctor
router.get("/my", authenticate, getMySlots);

// PATCH /slots/:slotId
// Update an existing slot
router.patch("/:slotId", authenticate, updateSlot);

// DELETE /slots/:slotId
// Soft-delete an existing slot
router.delete("/:slotId", authenticate, deleteSlot);

export default router;
