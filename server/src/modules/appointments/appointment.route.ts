import { Router } from "express";

import { USER_ROLES } from "../../config/constants.js";
import { authorize } from "../../middlewares/role.middleware.js";

import { createAppointment } from "./appointment.controller.js";

const router = Router();

// POST /api/v1/appointments
// Only authenticated patients can book appointments.
router.post("/", authorize(USER_ROLES.PATIENT), createAppointment);

export default router;
