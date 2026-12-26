import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import { createAppointment } from "./appointment.controller.js";

const router = Router();

// POST /api/v1/appointments
router.post("/", authenticate, createAppointment);

export default router;
